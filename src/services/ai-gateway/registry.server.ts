import type {
  AiClassifyRequest,
  AiClassifyResponse,
  AiGenerateRequest,
  AiGenerateResponse,
  AiModelsResponse,
  ApiProvider,
} from 'libraries/ai-gateway';
import { generateWithAnthropic, listAnthropicModels } from './anthropic.server';
import { generateWithGemini, listGeminiModels } from './gemini.server';
import { generateWithOpenAi, listOpenAiModels } from './openai.server';
import { generateWithOpencode, listOpencodeGatewayModels } from './opencode.server';
import {
  buildClassificationMessages,
  getClassificationJsonSchema,
  normalizeClassificationScores,
} from './shared.server';

export async function dispatchGenerate(
  req: AiGenerateRequest,
  apiKey: string,
): Promise<AiGenerateResponse> {
  switch (req.provider) {
    case 'anthropic':
      return generateWithAnthropic(req, apiKey);
    case 'gemini':
      return generateWithGemini(req, apiKey);
    case 'openai':
      return generateWithOpenAi(req, apiKey);
    case 'opencode':
      return generateWithOpencode(req, apiKey);
  }
}

export async function dispatchClassify(
  req: AiClassifyRequest,
  apiKey: string,
): Promise<AiClassifyResponse> {
  const startedAt = Date.now();
  const response = await dispatchGenerate(
    {
      jsonSchema: getClassificationJsonSchema(),
      maxOutputTokens: 1024,
      messages: buildClassificationMessages(req.text, req.labels, Boolean(req.multiLabel)),
      model: req.model,
      provider: req.provider,
      schemaName: 'classification_result',
      signal: req.signal,
    },
    apiKey,
  );

  const normalized = normalizeClassificationScores(response.text, req.labels, req.topK);

  return {
    backend: 'api',
    latencyMs: Date.now() - startedAt,
    modelId: req.model,
    provider: req.provider,
    scores: normalized.scores,
    topLabel: normalized.topLabel,
  };
}

export async function dispatchListModels(
  provider: ApiProvider,
  apiKey: string,
): Promise<AiModelsResponse> {
  let models;
  switch (provider) {
    case 'anthropic':
      models = await listAnthropicModels(apiKey);
      break;
    case 'gemini':
      models = await listGeminiModels(apiKey);
      break;
    case 'openai':
      models = await listOpenAiModels(apiKey);
      break;
    case 'opencode':
      models = await listOpencodeGatewayModels(apiKey);
      break;
  }

  return {
    models,
    ok: true,
    provider,
  };
}
