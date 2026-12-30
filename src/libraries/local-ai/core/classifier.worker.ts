import { env, ModelRegistry, pipeline } from '@huggingface/transformers';
import { getLocalModelById, resolveSafeDtype } from './model-catalog';
import type { LocalClassificationLabel, LocalClassificationScore, LocalDtype } from './types';

type WorkerRequest =
  | {
      dtype?: LocalDtype;
      id: string;
      modelId: string;
      type: 'download';
    }
  | {
      id: string;
      labels: readonly LocalClassificationLabel[];
      matryoshkaDim?: 128 | 256 | 512 | 768;
      modelId: string;
      text: string;
      topK?: number;
      type: 'classify';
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

interface ClassifierPipeLike {
  (input: unknown, options?: Record<string, unknown>): Promise<unknown>;
  dispose?: () => Promise<void>;
}

env.useBrowserCache = true;
env.allowLocalModels = false;

let activePipe: ClassifierPipeLike | null = null;
let activeModelId: null | string = null;
let loadingPromise: null | Promise<ClassifierPipeLike> = null;
let loadingModelId: null | string = null;
let downloadController: AbortController | null = null;
let taskQueue: Promise<void> = Promise.resolve();

function post(msg: Record<string, unknown>): void {
  self.postMessage(msg);
}

async function disposeActive(): Promise<void> {
  if (activePipe?.dispose) {
    try {
      await activePipe.dispose();
    } catch {
      // Best-effort GPU disposal
    }
  }
  activePipe = null;
  activeModelId = null;
}

function l2Normalize(vec: number[]): number[] {
  let sumSq = 0;
  for (const val of vec) {
    sumSq += val * val;
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return vec;
  return vec.map((val) => val / norm);
}

function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i += 1) {
    dot += (a[i] ?? 0) * (b[i] ?? 0);
  }
  return Math.max(0, Math.min(1, (dot + 1) / 2));
}

function toVector(raw: unknown, matryoshkaDim?: number): number[] {
  const maybeTensor = raw as { data?: ArrayLike<number> };
  const source = maybeTensor?.data ? Array.from(maybeTensor.data) : [];
  const sliced = matryoshkaDim && matryoshkaDim > 0 ? source.slice(0, matryoshkaDim) : source;
  return l2Normalize(sliced);
}

async function doLoadPipe(
  modelId: string,
  requestedDtype?: LocalDtype,
): Promise<ClassifierPipeLike> {
  await disposeActive();
  const entry = getLocalModelById('classifier', modelId);
  const dtype = entry ? resolveSafeDtype(entry, requestedDtype) : (requestedDtype ?? 'q8');
  const task = entry?.strategy === 'cross-encoder' ? 'text-classification' : 'feature-extraction';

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
      ) => Promise<ClassifierPipeLike>
    )(task, modelId, {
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

    activePipe = loaded;
    activeModelId = modelId;
    return loaded;
  } finally {
    env.fetch = baseFetch;
    if (downloadController === controller) {
      downloadController = null;
    }
  }
}

async function loadPipe(modelId: string, requestedDtype?: LocalDtype): Promise<ClassifierPipeLike> {
  if (activePipe && activeModelId === modelId) {
    return activePipe;
  }
  if (loadingPromise && loadingModelId === modelId) {
    return loadingPromise;
  }

  loadingModelId = modelId;
  const promise = doLoadPipe(modelId, requestedDtype);
  loadingPromise = promise;

  try {
    return await promise;
  } finally {
    if (loadingPromise === promise) {
      loadingPromise = null;
      loadingModelId = null;
    }
  }
}

async function classifySequentialCrossEncoder(
  pipe: ClassifierPipeLike,
  text: string,
  labels: readonly LocalClassificationLabel[],
  index: number,
  acc: LocalClassificationScore[],
): Promise<LocalClassificationScore[]> {
  const label = labels[index];
  if (!label) return acc;
  const pair = {
    text,
    text_pair: `${label.label} ${label.description ?? ''}`.trim(),
  };
  const raw = (await pipe(pair, { topk: 1 })) as Array<{ score?: number }>;
  const score = typeof raw[0]?.score === 'number' ? raw[0].score : 0;
  acc.push({
    id: label.id,
    label: label.label,
    score: Math.max(0, Math.min(1, score)),
  });
  return classifySequentialCrossEncoder(pipe, text, labels, index + 1, acc);
}

async function embedLabelsSequential(
  pipe: ClassifierPipeLike,
  prefix: string,
  labels: readonly LocalClassificationLabel[],
  matryoshkaDim: number | undefined,
  textVec: readonly number[],
  index: number,
  acc: LocalClassificationScore[],
): Promise<LocalClassificationScore[]> {
  const label = labels[index];
  if (!label) return acc;
  const labelText = `${prefix}${label.label}${label.description ? `: ${label.description}` : ''}`;
  const labelTensor = await pipe(labelText, { normalize: true, pooling: 'mean' });
  acc.push({
    id: label.id,
    label: label.label,
    score: cosineSimilarity(textVec, toVector(labelTensor, matryoshkaDim)),
  });
  return embedLabelsSequential(pipe, prefix, labels, matryoshkaDim, textVec, index + 1, acc);
}

async function handleRequest(req: WorkerRequest): Promise<void> {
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
    await loadPipe(req.modelId, req.dtype);
    post({ id: req.id, modelId: req.modelId, type: 'ready' });
    return;
  }

  if (req.type === 'classify') {
    const startedAt = Date.now();
    const entry = getLocalModelById('classifier', req.modelId);
    const pipe = await loadPipe(req.modelId);
    const prefix = entry?.queryPrefix ?? '';
    const textInput = `${prefix}${req.text}`;

    let scores: LocalClassificationScore[];
    if (entry?.strategy === 'cross-encoder') {
      scores = await classifySequentialCrossEncoder(pipe, req.text, req.labels, 0, []);
    } else {
      const textTensor = await pipe(textInput, { normalize: true, pooling: 'mean' });
      const textVec = toVector(textTensor, req.matryoshkaDim);
      scores = await embedLabelsSequential(
        pipe,
        prefix,
        req.labels,
        req.matryoshkaDim,
        textVec,
        0,
        [],
      );
    }

    const sorted = scores.toSorted((a, b) => b.score - a.score);
    const limited = req.topK && req.topK > 0 ? sorted.slice(0, req.topK) : sorted;
    const topLabel: LocalClassificationScore = limited[0] ?? { id: '', label: '', score: 0 };

    post({
      id: req.id,
      latencyMs: Date.now() - startedAt,
      modelId: req.modelId,
      scores: limited,
      topLabel,
      type: 'classify-result',
    });
  }
}

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;

  if (req.type === 'cancel') {
    downloadController?.abort();
    downloadController = null;
    post({ id: req.id, type: 'cancelled' });
    return;
  }

  taskQueue = taskQueue.then(async () => {
    try {
      await handleRequest(req);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isAbort) {
        post({ id: req.id, type: 'cancelled' });
        return;
      }
      const message = err instanceof Error ? err.message : 'Erro no worker Classificador WebGPU.';
      post({ error: message, id: req.id, type: 'error' });
    }
  });
});
