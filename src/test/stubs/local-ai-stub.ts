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
  const states: Record<LocalModelKind, LocalDownloadState> = {
    classifier: {
      error: null,
      loadedBytes: 0,
      modelId: null,
      progressPercent: 0,
      status: 'idle',
      totalBytes: 0,
    },
    llm: {
      error: null,
      loadedBytes: 0,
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

  const emit = (kind: LocalModelKind, next: LocalDownloadState) => {
    states[kind] = next;
    for (const listener of listeners[kind]) {
      listener(next);
    }
  };

  return {
    cancelDownload(kind) {
      emit(kind, { ...states[kind], status: 'cancelled' });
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
    async clearCache(kind) {
      emit(kind, {
        error: null,
        loadedBytes: 0,
        modelId: null,
        progressPercent: 0,
        status: 'idle',
        totalBytes: 0,
      });
    },
    async dispose() {
      // no-op in stub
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
      return states[kind];
    },
    async probeDevice() {
      return options.probe ?? DEFAULT_PROBE;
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
      emit(kind, {
        error: null,
        loadedBytes: 100,
        modelId,
        progressPercent: 100,
        status: 'ready',
        totalBytes: 100,
      });
    },
    subscribeDownload(kind, listener) {
      listeners[kind].add(listener);
      listener(states[kind]);
      return () => {
        listeners[kind].delete(listener);
      };
    },
  };
}
