import { useSettingsStore } from '@/stores/settings-store';
import type { OpencodeTransportMode } from '@/types/domain';

export class OpencodeError extends Error {
  status?: number;
  code:
    | 'cors'
    | 'invalid-response'
    | 'missing-key'
    | 'network'
    | 'not-found'
    | 'rate-limit'
    | 'unauthorized';
  retryAfterSeconds?: number;

  constructor(
    message: string,
    code: OpencodeError['code'],
    options?: { retryAfterSeconds?: number; status?: number },
  ) {
    super(message);
    this.name = 'OpencodeError';
    this.code = code;
    this.status = options?.status;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

export function resolveOpencodeBaseUrl(
  mode: OpencodeTransportMode,
  customProxyUrl: string,
  directBaseUrl: string,
): string {
  if (mode === 'server-proxy') {
    return '/api/opencode';
  }
  if (mode === 'vite-proxy') {
    return '/__opencode';
  }
  if (mode === 'custom-proxy') {
    return customProxyUrl.replace(/\/+$/, '');
  }
  return (directBaseUrl || 'https://opencode.ai').replace(/\/+$/, '');
}

export interface OpencodeFetchOptions extends RequestInit {
  requireAuth?: boolean;
}

/**
 * Single centralized HTTP client for OpenCode Console API.
 * Enforces the 3-mode anti-CORS strategy (vite-proxy | custom-proxy | direct).
 */
export async function opencodeFetch(
  path: string,
  options: OpencodeFetchOptions = {},
): Promise<Response> {
  const settings = useSettingsStore.getState();
  const baseUrl = resolveOpencodeBaseUrl(
    settings.transportMode,
    settings.customProxyUrl,
    settings.directBaseUrl,
  );

  if (settings.transportMode === 'custom-proxy' && !baseUrl) {
    throw new OpencodeError(
      'Informe a URL do seu proxy customizado nas Configurações OpenCode.',
      'network',
    );
  }

  const requireAuth = options.requireAuth !== false;
  if (requireAuth && settings.transportMode !== 'server-proxy' && !settings.apiKey.trim()) {
    throw new OpencodeError(
      'Configure sua chave OpenCode (oc_sk_...) nas Configurações antes de executar ações de IA.',
      'missing-key',
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (settings.apiKey.trim()) {
    headers.set('Authorization', `Bearer ${settings.apiKey.trim()}`);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    const corsHint =
      settings.transportMode === 'direct'
        ? ' A API pública da OpenCode costuma bloquear CORS em navegadores. Troque para o modo "server-proxy" para usar o servidor SSR integrado.'
        : ' Verifique se o servidor SSR ou proxy está acessível.';
    throw new OpencodeError(`Falha de rede/CORS ao acessar ${normalizedPath}.${corsHint}`, 'cors');
  }

  if (response.status === 401 || response.status === 403) {
    throw new OpencodeError(
      'Chave OpenCode inválida, expirada ou sem permissão para este endpoint.',
      'unauthorized',
      { status: response.status },
    );
  }

  if (response.status === 429) {
    const retryHeader = response.headers.get('Retry-After');
    const retryAfterSeconds = retryHeader ? Number.parseInt(retryHeader, 10) : undefined;
    throw new OpencodeError(
      retryAfterSeconds && Number.isFinite(retryAfterSeconds)
        ? `Limite de requisições atingido (HTTP 429). Tente novamente em ${retryAfterSeconds}s.`
        : 'Limite de requisições atingido (HTTP 429). Aguarde antes de tentar novamente.',
      'rate-limit',
      { retryAfterSeconds, status: 429 },
    );
  }

  if (response.status === 404) {
    throw new OpencodeError(
      `Endpoint ${normalizedPath} retornou 404 (não encontrado ou desabilitado no workspace).`,
      'not-found',
      { status: 404 },
    );
  }

  if (!response.ok) {
    let detail: string;
    try {
      const text = await response.text();
      detail = text.slice(0, 240);
    } catch {
      detail = '';
    }
    throw new OpencodeError(
      `Erro HTTP ${response.status} em ${normalizedPath}${detail ? `: ${detail}` : ''}`,
      'network',
      { status: response.status },
    );
  }

  return response;
}

/**
 * Extracts raw JSON from an LLM message that might be wrapped in ```json fences.
 */
export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  return JSON.parse(candidate);
}

/**
 * Calls OpenCode Chat Completions and returns assistant text content.
 */
export async function opencodeChatCompletion(params: {
  model: string;
  system: string;
  temperature?: number;
  user: string;
}): Promise<string> {
  const res = await opencodeFetch('/inference/openai/v1/chat/completions', {
    body: JSON.stringify({
      messages: [
        { content: params.system, role: 'system' },
        { content: params.user, role: 'user' },
      ],
      model: params.model,
      temperature: params.temperature ?? 0.2,
    }),
    method: 'POST',
  });

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new OpencodeError('Resposta vazia recebida do modelo OpenCode.', 'invalid-response');
  }
  return content;
}
