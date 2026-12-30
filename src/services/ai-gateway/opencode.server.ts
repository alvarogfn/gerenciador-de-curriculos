import { z } from 'zod';
import type { AiGenerateRequest, AiGenerateResponse, RemoteModelInfo } from 'libraries/ai-gateway';
import {
  AiGatewayHttpError,
  ALLOWED_UPSTREAM_ORIGINS,
  mapUpstreamStatusError,
  readUpstreamErrorDetail,
  safeUpstreamFetch,
} from './shared.server';

const OPENCODE_ORIGIN = ALLOWED_UPSTREAM_ORIGINS.opencode;

const OpencodeModelsSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.string(),
        owned_by: z.string().optional(),
      }),
    )
    .default([]),
});

interface OpencodeChatPayload {
  choices?: Array<{ message?: { content?: string } }>;
}

function buildOpencodeHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
}

export async function listOpencodeGatewayModels(apiKey: string): Promise<RemoteModelInfo[]> {
  const res = await safeUpstreamFetch(`${OPENCODE_ORIGIN}/inference/v1/models`, {
    headers: buildOpencodeHeaders(apiKey),
    method: 'GET',
  });
  if (!res.ok) {
    throw mapUpstreamStatusError('opencode', res.status, await readUpstreamErrorDetail(res));
  }
  const json: unknown = await res.json();
  const parsed = OpencodeModelsSchema.parse(json);
  return parsed.data.map((m) => ({
    displayName: m.id,
    id: m.id,
  }));
}

export async function generateWithOpencode(
  req: AiGenerateRequest,
  apiKey: string,
): Promise<AiGenerateResponse> {
  const startedAt = Date.now();
  const body: Record<string, unknown> = {
    max_tokens: req.maxOutputTokens ?? 4096,
    messages: req.messages.map((m) => ({ content: m.content, role: m.role })),
    model: req.model,
  };

  if (req.jsonSchema) {
    body.response_format = {
      json_schema: {
        name: req.schemaName ?? 'structured_output',
        schema: req.jsonSchema,
        strict: true,
      },
      type: 'json_schema',
    };
  }

  const res = await safeUpstreamFetch(`${OPENCODE_ORIGIN}/inference/openai/v1/chat/completions`, {
    body: JSON.stringify(body),
    headers: buildOpencodeHeaders(apiKey),
    method: 'POST',
    signal: req.signal,
  });

  if (!res.ok) {
    throw mapUpstreamStatusError('opencode', res.status, await readUpstreamErrorDetail(res));
  }

  const data = (await res.json()) as OpencodeChatPayload;
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new AiGatewayHttpError('Resposta vazia recebida da OpenCode.', 502, 'empty-response');
  }

  return {
    backend: 'api',
    latencyMs: Date.now() - startedAt,
    modelId: req.model,
    provider: 'opencode',
    text: content,
  };
}
