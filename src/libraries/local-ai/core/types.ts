export type LocalHardwareTier = 'balanced' | 'heavy' | 'light' | 'unavailable';

export type LocalModelKind = 'classifier' | 'llm';

export type LocalModelTier = 'balanced' | 'heavy' | 'light';

export type LocalDtype = 'fp16' | 'fp32' | 'int8' | 'q4' | 'q4f16' | 'q8';

export type LocalClassifierStrategy = 'causal-reranker' | 'cross-encoder' | 'embedding-zeroshot';

export type LocalDownloadStatus =
  | 'cached'
  | 'cancelled'
  | 'downloading'
  | 'error'
  | 'idle'
  | 'initializing'
  | 'ready';

export interface WebGpuDeviceProbe {
  readonly deviceMemoryGb?: number;
  readonly hardwareTier: LocalHardwareTier;
  readonly maxBufferSizeBytes?: number;
  readonly maxStorageBufferBindingSizeBytes?: number;
  readonly reason?: string;
  readonly shaderF16: boolean;
  readonly storageQuotaBytes?: number;
  readonly storageUsageBytes?: number;
  readonly supported: boolean;
  readonly vendor?: string;
}

export interface LocalModelEntry {
  readonly allowedDtypes: readonly LocalDtype[];
  readonly defaultDtype: LocalDtype;
  readonly displayName: string;
  readonly forbiddenDtypes?: readonly LocalDtype[];
  readonly id: string;
  readonly kind: LocalModelKind;
  readonly license: string;
  readonly notes: string;
  readonly queryPrefix?: string;
  readonly sizeMb: number;
  readonly strategy?: LocalClassifierStrategy;
  readonly supportsMatryoshka?: boolean;
  readonly tier: LocalModelTier;
}

export interface LocalDownloadState {
  readonly cachedModelIds: readonly string[];
  readonly error: null | string;
  readonly loadedBytes: number;
  readonly loadedModelId: null | string;
  readonly modelId: null | string;
  readonly progressPercent: number;
  readonly status: LocalDownloadStatus;
  readonly totalBytes: number;
}

export interface LocalChatMessage {
  readonly content: string;
  readonly role: 'assistant' | 'system' | 'user';
}

export interface LocalGenerateInput {
  readonly enableThinking?: boolean;
  readonly jsonSchema?: Record<string, unknown>;
  readonly maxOutputTokens?: number;
  readonly messages: readonly LocalChatMessage[];
  readonly modelId: string;
  readonly signal?: AbortSignal;
}

export interface LocalGenerateOutput {
  readonly latencyMs: number;
  readonly modelId: string;
  readonly reasoning?: string;
  readonly text: string;
}

export interface LocalClassificationLabel {
  readonly description?: string;
  readonly id: string;
  readonly label: string;
}

export interface LocalClassifyInput {
  readonly labels: readonly LocalClassificationLabel[];
  readonly matryoshkaDim?: 128 | 256 | 512 | 768;
  readonly modelId: string;
  readonly multiLabel?: boolean;
  readonly signal?: AbortSignal;
  readonly text: string;
  readonly topK?: number;
}

export interface LocalClassificationScore {
  readonly id: string;
  readonly label: string;
  readonly score: number;
}

export interface LocalClassifyOutput {
  readonly latencyMs: number;
  readonly modelId: string;
  readonly scores: readonly LocalClassificationScore[];
  readonly topLabel: LocalClassificationScore;
}

export interface ILocalAiRuntime {
  cancelDownload(kind: LocalModelKind): void;
  classify(input: LocalClassifyInput): Promise<LocalClassifyOutput>;
  clearCache(kind: LocalModelKind, modelId: string): Promise<void>;
  dispose(kind: LocalModelKind): Promise<void>;
  generate(input: LocalGenerateInput): Promise<LocalGenerateOutput>;
  getDownloadState(kind: LocalModelKind): LocalDownloadState;
  probeDevice(): Promise<WebGpuDeviceProbe>;
  refreshCachedModels(): Promise<readonly string[]>;
  startDownload(kind: LocalModelKind, modelId: string): Promise<void>;
  subscribeDownload(
    kind: LocalModelKind,
    listener: (state: LocalDownloadState) => void,
  ): () => void;
}
