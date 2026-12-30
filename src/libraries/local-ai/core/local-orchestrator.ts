import {
  deleteModelFromCache,
  markModelCachedInIndex,
  scanCachedLocalModels,
} from './cache-inspector';
import { probeWebGpuDevice } from './device-probe';
import { requiresMutualEviction } from './model-catalog';
import type {
  ILocalAiRuntime,
  LocalClassifyInput,
  LocalClassifyOutput,
  LocalDownloadState,
  LocalGenerateInput,
  LocalGenerateOutput,
  LocalModelKind,
  WebGpuDeviceProbe,
} from './types';

interface PendingRpc {
  kind: LocalModelKind;
  reject: (err: Error) => void;
  resolve: (value: Record<string, unknown>) => void;
}

const BASE_IDLE_STATE: LocalDownloadState = {
  cachedModelIds: [],
  error: null,
  loadedBytes: 0,
  loadedModelId: null,
  modelId: null,
  progressPercent: 0,
  status: 'idle',
  totalBytes: 0,
};

function createReqId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Orchestrates two isolated WebGPU Dedicated Module Workers (`llm` and `classifier`).
 * Scans Cache Storage on startup so downloaded models remain visible across reloads,
 * enforces mutual eviction when combined VRAM exceeds `SAFE_COMBINED_VRAM_MB`,
 * and never falls back to CPU/WASM.
 */
export class LocalAiOrchestrator implements ILocalAiRuntime {
  private readonly workers: Partial<Record<LocalModelKind, Worker>> = {};
  private readonly pending = new Map<string, PendingRpc>();
  private readonly loadedModels: Partial<Record<LocalModelKind, string>> = {};
  private cachedModelIds = new Set<string>();
  private cacheScanStarted = false;
  private readonly downloadStates: Record<LocalModelKind, LocalDownloadState> = {
    classifier: BASE_IDLE_STATE,
    llm: BASE_IDLE_STATE,
  };
  private readonly listeners: Record<LocalModelKind, Set<(state: LocalDownloadState) => void>> = {
    classifier: new Set(),
    llm: new Set(),
  };

  private emitState(kind: LocalModelKind): void {
    const snapshot: LocalDownloadState = {
      ...this.downloadStates[kind],
      cachedModelIds: [...this.cachedModelIds],
      loadedModelId: this.loadedModels[kind] ?? null,
    };
    this.downloadStates[kind] = snapshot;
    for (const listener of this.listeners[kind]) {
      listener(snapshot);
    }
  }

  private setDownloadState(kind: LocalModelKind, patch: Partial<LocalDownloadState>): void {
    this.downloadStates[kind] = {
      ...this.downloadStates[kind],
      ...patch,
    };
    this.emitState(kind);
  }

  private ensureCacheScanned(): void {
    if (this.cacheScanStarted || typeof window === 'undefined') return;
    this.cacheScanStarted = true;
    void this.refreshCachedModels();
  }

  async refreshCachedModels(): Promise<readonly string[]> {
    const scanned = await scanCachedLocalModels();
    this.cachedModelIds = scanned;
    this.emitState('llm');
    this.emitState('classifier');
    return [...scanned];
  }

  private ensureWorker(kind: LocalModelKind): Worker {
    if (typeof Worker === 'undefined') {
      throw new Error('Web Workers indisponíveis no ambiente atual (SSR).');
    }
    const existing = this.workers[kind];
    if (existing) return existing;

    const worker =
      kind === 'llm'
        ? new Worker(new URL('./llm.worker.ts', import.meta.url), { type: 'module' })
        : new Worker(new URL('./classifier.worker.ts', import.meta.url), { type: 'module' });

    worker.addEventListener('message', (event: MessageEvent<Record<string, unknown>>) => {
      const data = event.data;
      if (data.type === 'progress') {
        const modelId = typeof data.modelId === 'string' ? data.modelId : null;
        if (modelId && this.cachedModelIds.has(modelId)) {
          this.setDownloadState(kind, {
            error: null,
            modelId,
            progressPercent: 100,
            status: 'initializing',
          });
          return;
        }
        this.setDownloadState(kind, {
          error: null,
          loadedBytes: typeof data.loadedBytes === 'number' ? data.loadedBytes : 0,
          modelId,
          progressPercent: typeof data.progressPercent === 'number' ? data.progressPercent : 0,
          status: 'downloading',
          totalBytes: typeof data.totalBytes === 'number' ? data.totalBytes : 0,
        });
        return;
      }

      if (data.type === 'initializing') {
        this.setDownloadState(kind, {
          error: null,
          modelId:
            typeof data.modelId === 'string' ? data.modelId : this.downloadStates[kind].modelId,
          progressPercent: 100,
          status: 'initializing',
        });
        return;
      }

      const id = typeof data.id === 'string' ? data.id : null;
      if (!id) return;
      const rpc = this.pending.get(id);
      if (!rpc) return;
      this.pending.delete(id);

      if (data.type === 'error') {
        const message = typeof data.error === 'string' ? data.error : 'Erro no worker WebGPU.';
        rpc.reject(new Error(message));
        return;
      }
      rpc.resolve(data);
    });

    worker.addEventListener('error', (err) => {
      const message = err.message || `Falha crítica no worker WebGPU (${kind}).`;
      delete this.loadedModels[kind];
      this.setDownloadState(kind, {
        error: message,
        status: 'error',
      });
      for (const [pendingId, rpc] of this.pending.entries()) {
        if (rpc.kind === kind) {
          this.pending.delete(pendingId);
          rpc.reject(new Error(message));
        }
      }
      this.workers[kind]?.terminate();
      delete this.workers[kind];
    });

    this.workers[kind] = worker;
    return worker;
  }

  private send(
    kind: LocalModelKind,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const worker = this.ensureWorker(kind);
    const id = createReqId();
    return new Promise((resolve, reject) => {
      this.pending.set(id, { kind, reject, resolve });
      worker.postMessage({ ...payload, id });
    });
  }

  private async evictPeerIfNeeded(kind: LocalModelKind, modelId: string): Promise<void> {
    const peerKind: LocalModelKind = kind === 'llm' ? 'classifier' : 'llm';
    const peerModelId = this.loadedModels[peerKind];
    if (!peerModelId) return;

    const llmId = kind === 'llm' ? modelId : peerModelId;
    const classifierId = kind === 'classifier' ? modelId : peerModelId;
    if (requiresMutualEviction(llmId, classifierId)) {
      await this.dispose(peerKind);
    }
  }

  private async assertWebGpuAvailable(): Promise<void> {
    const probe = await this.probeDevice();
    if (!probe.supported) {
      throw new Error(
        probe.reason ?? 'WebGPU não está disponível. Nenhum fallback WASM está habilitado.',
      );
    }
  }

  async probeDevice(): Promise<WebGpuDeviceProbe> {
    return probeWebGpuDevice();
  }

  getDownloadState(kind: LocalModelKind): LocalDownloadState {
    this.ensureCacheScanned();
    return {
      ...this.downloadStates[kind],
      cachedModelIds: [...this.cachedModelIds],
      loadedModelId: this.loadedModels[kind] ?? null,
    };
  }

  subscribeDownload(
    kind: LocalModelKind,
    listener: (state: LocalDownloadState) => void,
  ): () => void {
    this.listeners[kind].add(listener);
    listener(this.getDownloadState(kind));
    return () => {
      this.listeners[kind].delete(listener);
    };
  }

  async startDownload(kind: LocalModelKind, modelId: string): Promise<void> {
    await this.assertWebGpuAvailable();
    await this.evictPeerIfNeeded(kind, modelId);

    this.setDownloadState(kind, {
      error: null,
      loadedBytes: 0,
      modelId,
      progressPercent: 0,
      status: 'downloading',
      totalBytes: 0,
    });

    try {
      const res = await this.send(kind, { modelId, type: 'download' });
      if (res.type === 'cancelled') {
        this.setDownloadState(kind, {
          error: null,
          status: 'cancelled',
        });
        return;
      }
      this.loadedModels[kind] = modelId;
      this.cachedModelIds.add(modelId);
      markModelCachedInIndex(modelId);
      this.setDownloadState(kind, {
        error: null,
        modelId,
        progressPercent: 100,
        status: 'ready',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Falha ao baixar modelo WebGPU.';
      this.setDownloadState(kind, {
        error: message,
        status: 'error',
      });
      throw err;
    }
  }

  cancelDownload(kind: LocalModelKind): void {
    const worker = this.workers[kind];
    if (!worker) return;
    worker.postMessage({ id: createReqId(), type: 'cancel' });
    this.setDownloadState(kind, {
      error: null,
      status: 'cancelled',
    });
  }

  async dispose(kind: LocalModelKind): Promise<void> {
    const worker = this.workers[kind];
    if (!worker) return;
    try {
      await this.send(kind, { type: 'dispose' });
    } finally {
      delete this.loadedModels[kind];
      this.emitState(kind);
    }
  }

  async clearCache(kind: LocalModelKind, modelId: string): Promise<void> {
    if (this.loadedModels[kind] === modelId) {
      await this.dispose(kind);
    }
    if (this.workers[kind]) {
      await this.send(kind, { modelId, type: 'clear-cache' });
    }
    await deleteModelFromCache(modelId);
    this.cachedModelIds.delete(modelId);
    this.setDownloadState(kind, {
      error: null,
      loadedBytes: 0,
      modelId: null,
      progressPercent: 0,
      status: 'idle',
      totalBytes: 0,
    });
  }

  async generate(input: LocalGenerateInput): Promise<LocalGenerateOutput> {
    if (input.signal?.aborted) {
      throw new DOMException('Operação cancelada.', 'AbortError');
    }
    await this.assertWebGpuAvailable();
    await this.evictPeerIfNeeded('llm', input.modelId);

    const onAbort = () => {
      this.cancelDownload('llm');
    };
    input.signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const res = await this.send('llm', {
        enableThinking: input.enableThinking,
        jsonSchema: input.jsonSchema,
        maxOutputTokens: input.maxOutputTokens,
        messages: input.messages,
        modelId: input.modelId,
        type: 'generate',
      });
      this.loadedModels.llm = input.modelId;
      this.cachedModelIds.add(input.modelId);
      markModelCachedInIndex(input.modelId);
      this.setDownloadState('llm', {
        error: null,
        modelId: input.modelId,
        progressPercent: 100,
        status: 'ready',
      });
      return {
        latencyMs: typeof res.latencyMs === 'number' ? res.latencyMs : 0,
        modelId: typeof res.modelId === 'string' ? res.modelId : input.modelId,
        reasoning: typeof res.reasoning === 'string' ? res.reasoning : undefined,
        text: typeof res.text === 'string' ? res.text : '',
      };
    } finally {
      input.signal?.removeEventListener('abort', onAbort);
    }
  }

  async classify(input: LocalClassifyInput): Promise<LocalClassifyOutput> {
    if (input.signal?.aborted) {
      throw new DOMException('Operação cancelada.', 'AbortError');
    }
    await this.assertWebGpuAvailable();
    await this.evictPeerIfNeeded('classifier', input.modelId);

    const onAbort = () => {
      this.cancelDownload('classifier');
    };
    input.signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const res = await this.send('classifier', {
        labels: input.labels,
        matryoshkaDim: input.matryoshkaDim,
        modelId: input.modelId,
        text: input.text,
        topK: input.topK,
        type: 'classify',
      });
      this.loadedModels.classifier = input.modelId;
      this.cachedModelIds.add(input.modelId);
      markModelCachedInIndex(input.modelId);
      this.setDownloadState('classifier', {
        error: null,
        modelId: input.modelId,
        progressPercent: 100,
        status: 'ready',
      });
      return {
        latencyMs: typeof res.latencyMs === 'number' ? res.latencyMs : 0,
        modelId: typeof res.modelId === 'string' ? res.modelId : input.modelId,
        scores: Array.isArray(res.scores) ? (res.scores as LocalClassifyOutput['scores']) : [],
        topLabel: (res.topLabel as LocalClassifyOutput['topLabel']) ?? {
          id: '',
          label: '',
          score: 0,
        },
      };
    } finally {
      input.signal?.removeEventListener('abort', onAbort);
    }
  }
}

let singletonRuntime: ILocalAiRuntime | null = null;

export function getLocalAiRuntime(): ILocalAiRuntime {
  if (!singletonRuntime) {
    singletonRuntime = new LocalAiOrchestrator();
  }
  return singletonRuntime;
}

export function setLocalAiRuntimeForTesting(runtime: ILocalAiRuntime | null): void {
  singletonRuntime = runtime;
}
