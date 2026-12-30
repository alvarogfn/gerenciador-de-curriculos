import type {
  AiClassifyResponse,
  AiGenerateResponse,
  ChatMessage,
  ClassificationLabel,
} from 'libraries/ai-gateway';
import { getLocalAiRuntime } from 'libraries/local-ai';
import { useSettingsStore } from '@/stores/settings-store';
import { callApiClassify, callApiGenerate } from './api-client';
import {
  createLinkedAbortController,
  registerCloudClassifierController,
  registerCloudLlmController,
} from './cloud-abort-registry';

export interface HybridGenerateOptions {
  readonly enableWebSearch?: boolean;
  readonly jsonSchema?: Record<string, unknown>;
  readonly maxOutputTokens?: number;
  readonly messages: readonly ChatMessage[];
  readonly schemaName?: string;
  readonly signal?: AbortSignal;
}

export interface HybridClassifyOptions {
  readonly labels: readonly ClassificationLabel[];
  readonly multiLabel?: boolean;
  readonly signal?: AbortSignal;
  readonly text: string;
  readonly topK?: number;
}

/**
 * Returns the canonical execution signature `execution::provider::modelId`
 * used inside the Dexie `matches` SHA-256 hash to invalidate stale caches.
 */
export function buildMatchExecutionSignature(): string {
  const { ai } = useSettingsStore.getState();
  if (ai.local.enableLocalClassifier) {
    return `webgpu::local-webgpu::${ai.local.classifierModelId}`;
  }
  const provider = ai.api.classifierProvider;
  const modelId = ai.api.classifierModelId || ai.api.llmModelId;
  return `api::${provider}::${modelId}`;
}

/**
 * Routes generation strictly according to `enableLocalLlm`.
 * Never falls back to cloud API when `enableLocalLlm` is true.
 */
export async function routeGenerate(opts: HybridGenerateOptions): Promise<AiGenerateResponse> {
  const { ai } = useSettingsStore.getState();

  if (ai.local.enableLocalLlm) {
    if (opts.enableWebSearch) {
      throw new Error(
        'Pesquisa web (job-research) indisponível com "Habilitar LLM local" ativado. Desative o LLM local nas Configurações para executar busca web.',
      );
    }
    const local = await getLocalAiRuntime().generate({
      jsonSchema: opts.jsonSchema,
      maxOutputTokens: opts.maxOutputTokens,
      messages: opts.messages,
      modelId: ai.local.llmModelId,
      signal: opts.signal,
    });
    return {
      backend: 'webgpu',
      latencyMs: local.latencyMs,
      modelId: local.modelId,
      provider: 'local-webgpu',
      reasoning: local.reasoning,
      text: local.text,
    };
  }

  const { cleanup, controller } = createLinkedAbortController(opts.signal);
  const unregister = registerCloudLlmController(controller);
  try {
    return await callApiGenerate({
      enableWebSearch: opts.enableWebSearch,
      jsonSchema: opts.jsonSchema,
      maxOutputTokens: opts.maxOutputTokens,
      messages: opts.messages,
      model: ai.api.llmModelId,
      provider: ai.api.llmProvider,
      schemaName: opts.schemaName,
      signal: controller.signal,
    });
  } finally {
    unregister();
    cleanup();
  }
}

/**
 * Routes classification strictly according to `enableLocalClassifier`.
 * Never falls back to cloud API when `enableLocalClassifier` is true.
 */
export async function routeClassify(opts: HybridClassifyOptions): Promise<AiClassifyResponse> {
  const { ai } = useSettingsStore.getState();

  if (ai.local.enableLocalClassifier) {
    const local = await getLocalAiRuntime().classify({
      labels: opts.labels,
      matryoshkaDim: ai.local.matryoshkaDim,
      modelId: ai.local.classifierModelId,
      multiLabel: opts.multiLabel,
      signal: opts.signal,
      text: opts.text,
      topK: opts.topK,
    });
    return {
      backend: 'webgpu',
      latencyMs: local.latencyMs,
      modelId: local.modelId,
      provider: 'local-webgpu',
      scores: local.scores,
      topLabel: local.topLabel,
    };
  }

  const { cleanup, controller } = createLinkedAbortController(opts.signal);
  const unregister = registerCloudClassifierController(controller);
  try {
    return await callApiClassify({
      labels: opts.labels,
      model: ai.api.classifierModelId || ai.api.llmModelId,
      multiLabel: opts.multiLabel,
      provider: ai.api.classifierProvider,
      signal: controller.signal,
      text: opts.text,
      topK: opts.topK,
    });
  } finally {
    unregister();
    cleanup();
  }
}
