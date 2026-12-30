import { z } from 'zod';
import {
  normalizePortableJsonSchema,
  type AiGenerateRequest,
  type AiGenerateResponse,
  type RemoteModelInfo,
} from 'libraries/ai-gateway';
import {
  AiGatewayHttpError,
  ALLOWED_UPSTREAM_ORIGINS,
  mapUpstreamStatusError,
  readUpstreamErrorDetail,
  safeUpstreamFetch,
} from './shared.server';

const ANTHROPIC_VERSION = '2026-10-21';
const ANTHROPIC_ORIGIN = ALLOWED_UPSTREAM_ORIGINS.anthropic;

const AnthropicModelsSchema = z.object({
  data: z
    .array(
      z.object({
        capabilities: z.record(z.string(), z.unknown()).optional(),
        display_name: z.string().optional(),
        id: z.string(),
      }),
    )
    .default([]),
});

interface AnthropicContentBlock {
  text?: string;
  thinking?: string;
  type?: string;
}

interface AnthropicMessagesPayload {
  content?: AnthropicContentBlock[];
  stop_reason?: string;
}

function buildAnthropicHeaders(apiKey: string): Record<string, string> {
  return {
    'anthropic-version': ANTHROPIC_VERSION,
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
  };
}

function extractLastTextBlock(blocks: readonly AnthropicContentBlock[]): {
  reasoning?: string;
  text: string;
} {
  let lastText = '';
  let reasoning = '';
  for (const block of blocks) {
    if (block.type === 'text' && typeof block.text === 'string') {
      lastText = block.text;
    } else if (block.type === 'thinking' && typeof block.thinking === 'string') {
      reasoning += block.thinking;
    }
  }
  return {
    reasoning: reasoning.trim() || undefined,
    text: lastText,
  };
}

export async function listAnthropicModels(apiKey: string): Promise<RemoteModelInfo[]> {
  const res = await safeUpstreamFetch(`${ANTHROPIC_ORIGIN}/v1/models?lifecycle[]=active`, {
    headers: buildAnthropicHeaders(apiKey),
    method: 'GET',
  });
  if (!res.ok) {
    throw mapUpstreamStatusError('anthropic', res.status, await readUpstreamErrorDetail(res));
  }
  const json: unknown = await res.json();
  const parsed = AnthropicModelsSchema.parse(json);
  return parsed.data.map((m) => ({
    capabilities: m.capabilities ? Object.keys(m.capabilities) : undefined,
    displayName: m.display_name || m.id,
    id: m.id,
  }));
}

/**
 * Invokes Anthropic Messages API (`anthropic-version: 2026-10-21`).
 * Omits temperature/top_p/top_k unconditionally and rejects `schema_enforcement_failed`.
 */
export async function generateWithAnthropic(
  req: AiGenerateRequest,
  apiKey: string,
): Promise<AiGenerateResponse> {
  const startedAt = Date.now();
  const systemParts: string[] = [];
  const messages: Array<{ content: string; role: 'assistant' | 'user' }> = [];

  for (const msg of req.messages) {
    if (msg.role === 'system') {
      systemParts.push(msg.content);
    } else {
      messages.push({ content: msg.content, role: msg.role });
    }
  }

  // Never allow assistant prefill on Claude 4.6+/5.x with structured output
  if (messages.at(-1)?.role === 'assistant') {
    messages.pop();
  }

  const body: Record<string, unknown> = {
    max_tokens: req.maxOutputTokens ?? 4096,
    messages,
    model: req.model,
  };

  if (systemParts.length > 0) {
    body.system = systemParts.join('\n\n');
  }

  if (req.jsonSchema) {
    body.output_config = {
      format: {
        schema: normalizePortableJsonSchema(req.jsonSchema),
        type: 'json_schema',
      },
    };
  }

  if (req.enableWebSearch) {
    body.tools = [
      {
        name: 'web_search',
        type: 'web_search_20260318',
      },
    ];
  }

  const sendAttempt = async (allowRetry: boolean): Promise<AiGenerateResponse> => {
    const res = await safeUpstreamFetch(`${ANTHROPIC_ORIGIN}/v1/messages`, {
      body: JSON.stringify(body),
      headers: buildAnthropicHeaders(apiKey),
      method: 'POST',
      signal: req.signal,
    });

    if (!res.ok) {
      throw mapUpstreamStatusError('anthropic', res.status, await readUpstreamErrorDetail(res));
    }

    const data = (await res.json()) as AnthropicMessagesPayload;

    if (data.stop_reason === 'schema_enforcement_failed') {
      if (allowRetry) {
        return sendAttempt(false);
      }
      throw new AiGatewayHttpError(
        'Anthropic retornou stop_reason="schema_enforcement_failed" após nova tentativa.',
        502,
        'schema-enforcement-failed',
      );
    }

    const extracted = extractLastTextBlock(data.content ?? []);
    if (!extracted.text.trim()) {
      throw new AiGatewayHttpError(
        'Resposta vazia recebida da API Anthropic.',
        502,
        'empty-response',
      );
    }

    return {
      backend: 'api',
      latencyMs: Date.now() - startedAt,
      modelId: req.model,
      provider: 'anthropic',
      reasoning: extracted.reasoning,
      text: extracted.text,
    };
  };

  return sendAttempt(true);
}
