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

const GEMINI_ORIGIN = ALLOWED_UPSTREAM_ORIGINS.gemini;
const DEPRECATED_MODELS = new Set(['gemini-4-argon', 'models/gemini-4-argon']);

const GeminiModelsSchema = z.object({
  models: z
    .array(
      z.object({
        displayName: z.string().optional(),
        name: z.string(),
        supportedGenerationMethods: z.array(z.string()).optional(),
      }),
    )
    .default([]),
});

interface GeminiOutputItem {
  text?: string;
  thought?: boolean;
  type?: string;
}

interface GeminiGroundingChunk {
  web?: { title?: string; uri?: string };
}

interface GeminiContentBlock {
  annotations?: Array<{ title?: string; url?: string }>;
  text?: string;
  thought?: boolean;
  type?: string;
}

interface GeminiStep {
  content?: GeminiContentBlock[];
  summary?: Array<{ text?: string; type?: string }>;
  type?: string;
}

interface GeminiInteractionPayload {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    groundingMetadata?: { groundingChunks?: GeminiGroundingChunk[] };
  }>;
  errors?: Array<{ code?: string; message?: string }>;
  output_text?: string;
  outputs?: GeminiOutputItem[];
  status?: string;
  steps?: GeminiStep[];
}

function buildGeminiHeaders(apiKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-goog-api-key': apiKey,
  };
}

export async function listGeminiModels(apiKey: string): Promise<RemoteModelInfo[]> {
  const res = await safeUpstreamFetch(`${GEMINI_ORIGIN}/v1beta/models`, {
    headers: buildGeminiHeaders(apiKey),
    method: 'GET',
  });
  if (!res.ok) {
    throw mapUpstreamStatusError('gemini', res.status, await readUpstreamErrorDetail(res));
  }
  const json: unknown = await res.json();
  const parsed = GeminiModelsSchema.parse(json);
  return parsed.models
    .filter((m) => !DEPRECATED_MODELS.has(m.name))
    .map((m) => {
      const cleanId = m.name.replace(/^models\//, '');
      return {
        capabilities: m.supportedGenerationMethods,
        displayName: m.displayName || cleanId,
        id: cleanId,
      };
    });
}

function extractGeminiCitations(data: GeminiInteractionPayload): Citation[] | undefined {
  const citations: Citation[] = [];
  const chunks = data.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (chunks) {
    for (const chunk of chunks) {
      if (chunk.web?.uri) {
        citations.push({ title: chunk.web.title, url: chunk.web.uri });
      }
    }
  }
  if (Array.isArray(data.steps)) {
    for (const step of data.steps) {
      if (step.type !== 'model_output' || !Array.isArray(step.content)) continue;
      for (const block of step.content) {
        if (!Array.isArray(block.annotations)) continue;
        for (const ann of block.annotations) {
          if (ann.url) {
            citations.push({ title: ann.title, url: ann.url });
          }
        }
      }
    }
  }
  return citations.length > 0 ? citations : undefined;
}

export async function generateWithGemini(
  req: AiGenerateRequest,
  apiKey: string,
): Promise<AiGenerateResponse> {
  const startedAt = Date.now();
  const systemText = req.messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n');
  const conversationText = req.messages
    .filter((m) => m.role !== 'system')
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n\n');

  const body: Record<string, unknown> = {
    input: conversationText,
    model: req.model,
    store: false,
  };

  if (systemText) {
    body.system_instruction = systemText;
  }

  const generationConfig: Record<string, unknown> = {
    max_output_tokens: req.maxOutputTokens ?? 8192,
  };
  body.generation_config = generationConfig;

  if (req.jsonSchema) {
    body.response_format = {
      mime_type: 'application/json',
      schema: normalizePortableJsonSchema(req.jsonSchema),
      type: 'text',
    };
  }

  if (req.enableWebSearch) {
    body.tools = [{ type: 'google_search' }];
  }

  const res = await safeUpstreamFetch(`${GEMINI_ORIGIN}/v1beta/interactions`, {
    body: JSON.stringify(body),
    headers: buildGeminiHeaders(apiKey),
    method: 'POST',
    signal: req.signal,
  });

  if (!res.ok) {
    throw mapUpstreamStatusError('gemini', res.status, await readUpstreamErrorDetail(res));
  }

  const data = (await res.json()) as GeminiInteractionPayload;
  let text = data.output_text ?? '';
  let reasoning = '';

  if (!text && Array.isArray(data.steps)) {
    for (const step of data.steps) {
      if (step.type === 'thought') {
        for (const item of step.summary ?? []) {
          if (item.text) reasoning += item.text;
        }
        for (const block of step.content ?? []) {
          if (block.text) reasoning += block.text;
        }
      } else if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block.thought && block.text) {
            reasoning += block.text;
          } else if (block.text) {
            text += block.text;
          }
        }
      }
    }
  }

  if (!text && Array.isArray(data.outputs)) {
    for (const item of data.outputs) {
      if (item.thought && item.text) {
        reasoning += item.text;
      } else if (item.text) {
        text += item.text;
      }
    }
  }

  if (!text && Array.isArray(data.candidates?.[0]?.content?.parts)) {
    for (const part of data.candidates[0].content.parts) {
      if (part.thought && part.text) {
        reasoning += part.text;
      } else if (part.text) {
        text += part.text;
      }
    }
  }

  if (!text.trim()) {
    const apiErr = data.errors?.[0]?.message;
    const statusHint = data.status ? ` (status: ${data.status})` : '';
    const detail = apiErr ? `: ${apiErr}` : statusHint;
    throw new AiGatewayHttpError(
      `Resposta vazia recebida da API Gemini${detail}.`,
      502,
      'empty-response',
    );
  }

  return {
    backend: 'api',
    citations: extractGeminiCitations(data),
    latencyMs: Date.now() - startedAt,
    modelId: req.model,
    provider: 'gemini',
    reasoning: reasoning.trim() || undefined,
    text,
  };
}
