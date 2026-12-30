import type {
  AiClassifyRequest,
  AiClassifyResponse,
  AiGenerateRequest,
  AiGenerateResponse,
  AiModelsResponse,
  ApiProvider,
} from 'libraries/ai-gateway';
import { useSettingsStore } from '@/stores/settings-store';

function buildHeaders(provider: ApiProvider): HeadersInit {
  const apiKey = useSettingsStore.getState().providerKeys[provider]?.trim() ?? '';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers['X-AI-Api-Key'] = apiKey;
  }
  return headers;
}

async function readApiError(response: Response): Promise<string> {
  try {
    const json = (await response.json()) as { error?: string };
    if (typeof json.error === 'string' && json.error.trim()) {
      return json.error;
    }
  } catch {
    // ignore JSON parse errors
  }
  return `Erro HTTP ${response.status} na rota de IA.`;
}

export async function callApiGenerate(request: AiGenerateRequest): Promise<AiGenerateResponse> {
  const response = await fetch('/api/ai/generate', {
    body: JSON.stringify({
      enableWebSearch: request.enableWebSearch,
      jsonSchema: request.jsonSchema,
      maxOutputTokens: request.maxOutputTokens,
      messages: request.messages,
      model: request.model,
      provider: request.provider,
      schemaName: request.schemaName,
    }),
    headers: buildHeaders(request.provider),
    method: 'POST',
    signal: request.signal,
  });

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }
  return (await response.json()) as AiGenerateResponse;
}

export async function callApiClassify(request: AiClassifyRequest): Promise<AiClassifyResponse> {
  const response = await fetch('/api/ai/classify', {
    body: JSON.stringify({
      labels: request.labels,
      model: request.model,
      multiLabel: request.multiLabel,
      provider: request.provider,
      text: request.text,
      topK: request.topK,
    }),
    headers: buildHeaders(request.provider),
    method: 'POST',
    signal: request.signal,
  });

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }
  return (await response.json()) as AiClassifyResponse;
}

export async function callApiListModels(provider: ApiProvider): Promise<AiModelsResponse> {
  const response = await fetch('/api/ai/models', {
    body: JSON.stringify({ provider }),
    headers: buildHeaders(provider),
    method: 'POST',
  });

  if (!response.ok) {
    return {
      error: await readApiError(response),
      models: [],
      ok: false,
      provider,
    };
  }
  return (await response.json()) as AiModelsResponse;
}
