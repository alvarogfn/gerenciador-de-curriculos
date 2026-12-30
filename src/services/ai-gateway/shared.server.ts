import { z } from 'zod';
import {
  parseStructuredJson,
  zodToPortableJsonSchema,
  type ApiProvider,
  type ClassificationLabel,
  type ClassificationScore,
} from 'libraries/ai-gateway';

export const NO_INDEX_HEADER = 'noindex, nofollow, noarchive, nosnippet, noimageindex';

export const NO_STORE_HEADERS: Readonly<Record<string, string>> = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': NO_INDEX_HEADER,
};

export const ALLOWED_UPSTREAM_ORIGINS: Readonly<Record<ApiProvider, string>> = {
  anthropic: 'https://api.anthropic.com',
  gemini: 'https://generativelanguage.googleapis.com',
  openai: 'https://api.openai.com',
  opencode: 'https://opencode.ai',
};

const ALLOWED_HOSTNAMES = new Set(
  Object.values(ALLOWED_UPSTREAM_ORIGINS).map((origin) => new URL(origin).hostname),
);

const ENV_KEY_BY_PROVIDER: Readonly<Record<ApiProvider, string>> = {
  anthropic: 'ANTHROPIC_API_KEY',
  gemini: 'GEMINI_API_KEY',
  openai: 'OPENAI_API_KEY',
  opencode: 'OPENCODE_API_KEY',
};

const PRINTABLE_ASCII_NO_WS = /^[\x21-\x7E]+$/;
const MAX_API_KEY_LENGTH = 512;

export class AiGatewayHttpError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, status: number, code = 'upstream-error') {
    super(message);
    this.name = 'AiGatewayHttpError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Verifies that a target upstream URL uses HTTPS and matches the strict host allowlist.
 * Prevents open-proxy / SSRF abuse on Railway.
 */
export function assertAllowedUpstreamUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AiGatewayHttpError('URL de upstream inválida.', 403, 'disallowed-host');
  }

  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTNAMES.has(parsed.hostname)) {
    throw new AiGatewayHttpError(
      `Host de upstream não permitido: ${parsed.hostname}`,
      403,
      'disallowed-host',
    );
  }

  return parsed;
}

/**
 * Validates format and length of a supplied API key without ever returning or logging it.
 */
export function validateApiKeyFormat(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    throw new AiGatewayHttpError('Chave de API ausente.', 401, 'missing-key');
  }
  if (trimmed.length > MAX_API_KEY_LENGTH || !PRINTABLE_ASCII_NO_WS.test(trimmed)) {
    throw new AiGatewayHttpError('Formato de chave de API inválido.', 400, 'invalid-key-format');
  }
  return trimmed;
}

/**
 * Resolves the API key from the `X-AI-Api-Key` header with optional server env fallback.
 * Never logs or echoes the resolved secret.
 */
export function resolveProviderApiKey(request: Request, provider: ApiProvider): string {
  const headerKey = request.headers.get('X-AI-Api-Key');
  if (headerKey !== null && headerKey.trim() !== '') {
    return validateApiKeyFormat(headerKey);
  }
  const envName = ENV_KEY_BY_PROVIDER[provider];
  const envKey = typeof process !== 'undefined' ? process.env[envName] : undefined;
  if (envKey && envKey.trim() !== '') {
    return validateApiKeyFormat(envKey);
  }
  throw new AiGatewayHttpError(
    `Chave de API não configurada para o provedor "${provider}".`,
    401,
    'missing-key',
  );
}

/**
 * Executes a fetch call only after validating the destination against the strict host allowlist.
 */
export async function safeUpstreamFetch(url: string, init: RequestInit): Promise<Response> {
  const validated = assertAllowedUpstreamUrl(url);
  return fetch(validated, init);
}

export async function readUpstreamErrorDetail(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.slice(0, 280);
  } catch {
    return '';
  }
}

export function mapUpstreamStatusError(
  provider: ApiProvider,
  status: number,
  detail: string,
): AiGatewayHttpError {
  if (status === 401 || status === 403) {
    return new AiGatewayHttpError(
      `Autenticação recusada por ${provider} (HTTP ${status}). Verifique sua chave de API.`,
      status,
      'unauthorized',
    );
  }
  if (status === 402 || status === 429) {
    return new AiGatewayHttpError(
      `Limite de uso ou cota atingido em ${provider} (HTTP ${status}).`,
      status,
      'rate-limit',
    );
  }
  if (status === 529) {
    return new AiGatewayHttpError(
      `Provedor ${provider} temporariamente sobrecarregado (HTTP 529).`,
      529,
      'overloaded',
    );
  }
  return new AiGatewayHttpError(
    `Erro HTTP ${status} em ${provider}${detail ? `: ${detail}` : ''}`,
    status >= 400 && status < 600 ? status : 502,
    'upstream-error',
  );
}

export const ClassificationOutputSchema = z.object({
  scores: z.array(
    z.object({
      id: z.string(),
      score: z.number().min(0).max(1),
    }),
  ),
});

export function getClassificationJsonSchema(): Record<string, unknown> {
  return zodToPortableJsonSchema(ClassificationOutputSchema);
}

export function buildClassificationMessages(
  text: string,
  labels: readonly ClassificationLabel[],
  multiLabel: boolean,
): Array<{ content: string; role: 'system' | 'user' }> {
  const labelLines = labels
    .map(
      (l) => `- id: "${l.id}" | label: "${l.label}"${l.description ? ` | ${l.description}` : ''}`,
    )
    .join('\n');

  return [
    {
      content: [
        'You are a strict semantic classifier.',
        multiLabel
          ? 'Score every candidate label independently from 0.0 to 1.0.'
          : 'Score every candidate label from 0.0 to 1.0 so scores sum to roughly 1.0.',
        'Return ONLY JSON matching the provided schema: { "scores": [{ "id": string, "score": number }] }.',
      ].join(' '),
      role: 'system',
    },
    {
      content: `Candidate labels:\n${labelLines}\n\nText to classify:\n${text.slice(0, 8000)}`,
      role: 'user',
    },
  ];
}

export function normalizeClassificationScores(
  rawText: string,
  labels: readonly ClassificationLabel[],
  topK?: number,
): { scores: ClassificationScore[]; topLabel: ClassificationScore } {
  const parsed = parseStructuredJson(rawText, ClassificationOutputSchema);
  const byId = new Map(parsed.scores.map((s) => [s.id, s.score]));
  const full = labels
    .map((label) => ({
      id: label.id,
      label: label.label,
      score: Math.max(0, Math.min(1, byId.get(label.id) ?? 0)),
    }))
    .toSorted((a, b) => b.score - a.score);

  const limited = topK && topK > 0 ? full.slice(0, topK) : full;
  const fallback: ClassificationScore = { id: '', label: '', score: 0 };
  return {
    scores: limited,
    topLabel: limited[0] ?? fallback,
  };
}

export function errorJsonResponse(err: unknown): Response {
  if (err instanceof AiGatewayHttpError) {
    return Response.json(
      { code: err.code, error: err.message },
      { headers: NO_STORE_HEADERS, status: err.status },
    );
  }
  const message = err instanceof Error ? err.message : 'Erro interno no gateway de IA.';
  return Response.json(
    { code: 'internal-error', error: message },
    { headers: NO_STORE_HEADERS, status: 500 },
  );
}
