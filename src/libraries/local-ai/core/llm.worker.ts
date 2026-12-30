import { env, ModelRegistry, pipeline } from '@huggingface/transformers';
import { StructuredOutputProcessor } from '@huggingface/transformers-structured-output';
import { getLocalModelById, resolveSafeDtype } from './model-catalog';
import type { LocalChatMessage, LocalDtype } from './types';

type WorkerRequest =
  | {
      dtype?: LocalDtype;
      id: string;
      modelId: string;
      type: 'download';
    }
  | {
      enableThinking?: boolean;
      id: string;
      jsonSchema?: Record<string, unknown>;
      maxOutputTokens?: number;
      messages: readonly LocalChatMessage[];
      modelId: string;
      type: 'generate';
    }
  | {
      id: string;
      modelId?: string;
      type: 'clear-cache';
    }
  | {
      id: string;
      type: 'cancel';
    }
  | {
      id: string;
      type: 'dispose';
    };

interface TextGeneratorLike {
  (input: unknown, options?: Record<string, unknown>): Promise<Array<{ generated_text?: unknown }>>;
  dispose?: () => Promise<void>;
  tokenizer?: unknown;
}

env.useBrowserCache = true;
env.allowLocalModels = false;

let activeGenerator: null | TextGeneratorLike = null;
let activeModelId: null | string = null;
let downloadController: AbortController | null = null;

function post(msg: Record<string, unknown>): void {
  self.postMessage(msg);
}

async function disposeActive(): Promise<void> {
  if (activeGenerator?.dispose) {
    try {
      await activeGenerator.dispose();
    } catch {
      // Best-effort GPU disposal
    }
  }
  activeGenerator = null;
  activeModelId = null;
}

async function loadGenerator(
  modelId: string,
  requestedDtype?: LocalDtype,
): Promise<TextGeneratorLike> {
  if (activeGenerator && activeModelId === modelId) {
    return activeGenerator;
  }

  await disposeActive();
  const entry = getLocalModelById('llm', modelId);
  const dtype = entry ? resolveSafeDtype(entry, requestedDtype) : (requestedDtype ?? 'q4');

  downloadController?.abort();
  const controller = new AbortController();
  downloadController = controller;

  const baseFetch = globalThis.fetch.bind(globalThis);
  const customFetch: typeof fetch = (input, init) =>
    baseFetch(input, { ...init, signal: controller.signal });
  env.fetch = customFetch;

  let sawProgressTotal = false;

  try {
    const loaded = await (
      pipeline as unknown as (
        task: string,
        model: string,
        options: Record<string, unknown>,
      ) => Promise<TextGeneratorLike>
    )('text-generation', modelId, {
      device: 'webgpu',
      dtype,
      progress_callback: (event: Record<string, unknown>) => {
        if (event.status === 'progress_total') {
          sawProgressTotal = true;
          const loadedBytes = typeof event.loaded === 'number' ? event.loaded : 0;
          const totalBytes = typeof event.total === 'number' ? event.total : 0;
          const progressPercent =
            typeof event.progress === 'number'
              ? Math.round(event.progress)
              : totalBytes > 0
                ? Math.round((loadedBytes / totalBytes) * 100)
                : 0;
          if (progressPercent >= 100) {
            post({ modelId, type: 'initializing' });
          } else {
            post({
              loadedBytes,
              modelId,
              progressPercent,
              totalBytes,
              type: 'progress',
            });
          }
          return;
        }
        if (!sawProgressTotal && event.status === 'progress') {
          const loadedBytes = typeof event.loaded === 'number' ? event.loaded : 0;
          const totalBytes = typeof event.total === 'number' ? event.total : 0;
          const progressPercent =
            totalBytes > 0 ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100)) : 0;
          post({
            loadedBytes,
            modelId,
            progressPercent,
            totalBytes,
            type: 'progress',
          });
        }
      },
    });

    activeGenerator = loaded;
    activeModelId = modelId;
    return loaded;
  } finally {
    env.fetch = baseFetch;
    if (downloadController === controller) {
      downloadController = null;
    }
  }
}

function extractGeneratedText(result: Array<{ generated_text?: unknown }>): string {
  const first = result[0]?.generated_text;
  if (typeof first === 'string') return first;
  if (Array.isArray(first)) {
    const last = first.at(-1) as { content?: unknown } | undefined;
    if (typeof last?.content === 'string') return last.content;
  }
  return '';
}

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;

  void (async () => {
    try {
      if (req.type === 'cancel') {
        downloadController?.abort();
        downloadController = null;
        post({ id: req.id, type: 'cancelled' });
        return;
      }

      if (req.type === 'dispose') {
        await disposeActive();
        post({ id: req.id, type: 'disposed' });
        return;
      }

      if (req.type === 'clear-cache') {
        if (!req.modelId || activeModelId === req.modelId) {
          await disposeActive();
        }
        if (req.modelId) {
          await ModelRegistry.clear_cache(req.modelId);
        } else if (typeof caches !== 'undefined') {
          await caches.delete('transformers-cache');
        }
        post({ id: req.id, type: 'cache-cleared' });
        return;
      }

      if (req.type === 'download') {
        await loadGenerator(req.modelId, req.dtype);
        post({ id: req.id, modelId: req.modelId, type: 'ready' });
        return;
      }

      if (req.type === 'generate') {
        const startedAt = Date.now();
        const generator = await loadGenerator(req.modelId);
        const options: Record<string, unknown> = {
          do_sample: false,
          max_new_tokens: req.maxOutputTokens ?? 1024,
          return_full_text: false,
        };

        if (req.jsonSchema && generator.tokenizer) {
          const ProcessorCtor = StructuredOutputProcessor as unknown as new (
            tokenizer: unknown,
            config: Record<string, unknown>,
          ) => unknown;
          const processor = new ProcessorCtor(generator.tokenizer, {
            enable_thinking: Boolean(req.enableThinking),
            json_schema: req.jsonSchema,
            type: 'json_schema',
          });
          options.logits_processor = [processor];
        }

        const promptInput = req.messages.map((m) => ({
          content: m.content,
          role: m.role,
        }));
        const output = await generator(promptInput, options);
        const text = extractGeneratedText(output);

        post({
          id: req.id,
          latencyMs: Date.now() - startedAt,
          modelId: req.modelId,
          text,
          type: 'generate-result',
        });
      }
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isAbort) {
        post({ id: req.id, type: 'cancelled' });
        return;
      }
      const message = err instanceof Error ? err.message : 'Erro no worker LLM WebGPU.';
      post({ error: message, id: req.id, type: 'error' });
    }
  })();
});
