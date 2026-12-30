import { z } from 'zod';
import {
  normalizePortableJsonSchema,
  type AiGenerateRequest,
  type AiGenerateResponse,
  type Citation,
  type RemoteModelInfo,
} from 'libraries/ai-gateway';
import {
  AiGatewayHttpError,
  ALLOWED_UPSTREAM_ORIGINS,
  mapUpstreamStatusError,
  readUpstreamErrorDetail,
  safeUpstreamFetch,
} from './shared.server';

const OPENAI_ORIGIN = ALLOWED_UPSTREAM_ORIGINS.openai;

const OpenAiModelsSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.string(),
        owned_by: z.string().optional(),
      }),
    )
    .default([]),
});

interface OpenAiOutputContent {
  annotations?: Array<{ title?: string; type?: string; url?: string }>;
  text?: string;
  type?: string;
}

interface OpenAiResponsesPayload {
  incomplete_details?: unknown;
  output?: Array<{
    content?: OpenAiOutputContent[];
    type?: string;
  }>;
  output_text?: string;
  status?: string;
}

function buildOpenAiHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
}

export async function listOpenAiModels(apiKey: string): Promise<RemoteModelInfo[]> {
  const res = await safeUpstreamFetch(`${OPENAI_ORIGIN}/v1/models`, {
    headers: buildOpenAiHeaders(apiKey),
    method: 'GET',
  });
  if (!res.ok) {
    throw mapUpstreamStatusError('openai', res.status, await readUpstreamErrorDetail(res));
  }
  const json: unknown = await res.json();
  const parsed = OpenAiModelsSchema.parse(json);
  return parsed.data.map((m) => ({
    displayName: m.id,
    id: m.id,
  }));
}

/**
 * Invokes OpenAI Responses API with `store: false` and `background: false`.
 * Verifies `status === 'completed'` and `incomplete_details === null`.
 */
export async function generateWithOpenAi(
  req: AiGenerateRequest,
  apiKey: string,
): Promise<AiGenerateResponse> {
  const startedAt = Date.now();
  const body: Record<string, unknown> = {
    background: false,
    input: req.messages.map((m) => ({ content: m.content, role: m.role })),
    max_output_tokens: req.maxOutputTokens ?? 4096,
    model: req.model,
    store: false,
  };

  if (req.jsonSchema) {
    body.text = {
      format: {
        name: req.schemaName ?? 'structured_output',
        schema: normalizePortableJsonSchema(req.jsonSchema),
        strict: true,
        type: 'json_schema',
      },
    };
  }

  if (req.enableWebSearch) {
    body.tools = [{ type: 'web_search' }];
  }

  const res = await safeUpstreamFetch(`${OPENAI_ORIGIN}/v1/responses`, {
    body: JSON.stringify(body),
    headers: buildOpenAiHeaders(apiKey),
    method: 'POST',
    signal: req.signal,
  });

  if (!res.ok) {
    throw mapUpstreamStatusError('openai', res.status, await readUpstreamErrorDetail(res));
  }

  const data = (await res.json()) as OpenAiResponsesPayload;
  if (data.status && data.status !== 'completed') {
    throw new AiGatewayHttpError(
      `OpenAI Responses API retornou status "${data.status}".`,
      502,
      'incomplete-response',
    );
  }
  if (data.incomplete_details !== null && data.incomplete_details !== undefined) {
    throw new AiGatewayHttpError(
      'Resposta incompleta recebida da OpenAI Responses API.',
      502,
      'incomplete-response',
    );
  }

  let text = data.output_text ?? '';
  const citations: Citation[] = [];

  for (const item of data.output ?? []) {
    for (const part of item.content ?? []) {
      if (!text && part.type === 'output_text' && typeof part.text === 'string') {
        text = part.text;
      }
      for (const ann of part.annotations ?? []) {
        if (ann.url) {
          citations.push({ title: ann.title, url: ann.url });
        }
      }
    }
  }

  if (!text.trim()) {
    throw new AiGatewayHttpError('Resposta vazia recebida da API OpenAI.', 502, 'empty-response');
  }

  return {
    backend: 'api',
    citations: citations.length > 0 ? citations : undefined,
    latencyMs: Date.now() - startedAt,
    modelId: req.model,
    provider: 'openai',
    text,
  };
}
