import type {
  ILocalAiRuntime,
  LocalClassifyInput,
  LocalClassifyOutput,
  LocalDownloadState,
  LocalGenerateInput,
  LocalGenerateOutput,
  LocalModelKind,
  WebGpuDeviceProbe,
} from 'libraries/local-ai';

export interface LocalAiStubOptions {
  readonly cachedModelIds?: readonly string[];
  readonly classifyError?: Error;
  readonly generateError?: Error;
  readonly generateText?: string;
  readonly probe?: WebGpuDeviceProbe;
}

const DEFAULT_PROBE: WebGpuDeviceProbe = {
  deviceMemoryGb: 16,
  hardwareTier: 'balanced',
  maxBufferSizeBytes: 2 * 1024 * 1024 * 1024,
  shaderF16: true,
  supported: true,
  vendor: 'stub-gpu',
};

export function createLocalAiStub(options: LocalAiStubOptions = {}): ILocalAiRuntime {
  const cached = new Set<string>(options.cachedModelIds ?? []);
  const states: Record<LocalModelKind, LocalDownloadState> = {
    classifier: {
      cachedModelIds: [...cached],
      error: null,
      loadedBytes: 0,
      loadedModelId: null,
      modelId: null,
      progressPercent: 0,
      status: 'idle',
      totalBytes: 0,
    },
    llm: {
      cachedModelIds: [...cached],
      error: null,
      loadedBytes: 0,
      loadedModelId: null,
      modelId: null,
      progressPercent: 0,
      status: 'idle',
      totalBytes: 0,
    },
  };
  const listeners: Record<LocalModelKind, Set<(state: LocalDownloadState) => void>> = {
    classifier: new Set(),
    llm: new Set(),
  };

  const emit = (kind: LocalModelKind, next: Partial<LocalDownloadState>) => {
    const merged: LocalDownloadState = {
      ...states[kind],
      ...next,
      cachedModelIds: [...cached],
    };
    states[kind] = merged;
    for (const listener of listeners[kind]) {
      listener(merged);
    }
  };

  return {
    cancelDownload(kind) {
      emit(kind, { status: 'cancelled' });
    },
    async classify(input: LocalClassifyInput): Promise<LocalClassifyOutput> {
      if (options.classifyError) throw options.classifyError;
      const scores = input.labels.map((label, idx) => ({
        id: label.id,
        label: label.label,
        score: Math.max(0.1, 0.9 - idx * 0.2),
      }));
      return {
        latencyMs: 5,
        modelId: input.modelId,
        scores,
        topLabel: scores[0] ?? { id: '', label: '', score: 0 },
      };
    },
    async clearCache(kind, modelId) {
      cached.delete(modelId);
      emit(kind, {
        error: null,
        loadedBytes: 0,
        loadedModelId: states[kind].loadedModelId === modelId ? null : states[kind].loadedModelId,
        modelId: null,
        progressPercent: 0,
        status: 'idle',
        totalBytes: 0,
      });
    },
    async dispose(kind) {
      emit(kind, { loadedModelId: null });
    },
    async generate(input: LocalGenerateInput): Promise<LocalGenerateOutput> {
      if (options.generateError) throw options.generateError;
      return {
        latencyMs: 10,
        modelId: input.modelId,
        text: options.generateText ?? '{"ok":true}',
      };
    },
    getDownloadState(kind) {
      return { ...states[kind], cachedModelIds: [...cached] };
    },
    async probeDevice() {
      return options.probe ?? DEFAULT_PROBE;
    },
    async refreshCachedModels() {
      emit('llm', {});
      emit('classifier', {});
      return [...cached];
    },
    async startDownload(kind, modelId) {
      emit(kind, {
        error: null,
        loadedBytes: 50,
        modelId,
        progressPercent: 50,
        status: 'downloading',
        totalBytes: 100,
      });
      cached.add(modelId);
      emit(kind, {
        error: null,
        loadedBytes: 100,
        loadedModelId: modelId,
        modelId,
        progressPercent: 100,
        status: 'ready',
        totalBytes: 100,
      });
    },
    subscribeDownload(kind, listener) {
      listeners[kind].add(listener);
      listener(this.getDownloadState(kind));
      return () => {
        listeners[kind].delete(listener);
      };
    },
  };
}
