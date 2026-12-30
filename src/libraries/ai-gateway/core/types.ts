export type ApiProvider = 'anthropic' | 'gemini' | 'openai' | 'opencode';

export const API_PROVIDERS: readonly ApiProvider[] = [
  'opencode',
  'gemini',
  'anthropic',
  'openai',
] as const;

export type ExecutionBackend = 'api' | 'webgpu';

export type ModelTier = 'balanced' | 'heavy' | 'light';

export type ClassifierStrategy = 'causal-reranker' | 'cross-encoder' | 'embedding-zeroshot';

export interface ChatMessage {
  readonly content: string;
  readonly role: 'assistant' | 'system' | 'user';
}

export interface Citation {
  readonly snippet?: string;
  readonly title?: string;
  readonly url: string;
}

export interface AiGenerateRequest {
  readonly enableWebSearch?: boolean;
  readonly jsonSchema?: Record<string, unknown>;
  readonly maxOutputTokens?: number;
  readonly messages: readonly ChatMessage[];
  readonly model: string;
  readonly provider: ApiProvider;
  readonly schemaName?: string;
  readonly signal?: AbortSignal;
}

export interface AiGenerateResponse {
  readonly backend: ExecutionBackend;
  readonly citations?: readonly Citation[];
  readonly latencyMs: number;
  readonly modelId: string;
  readonly provider: 'local-webgpu' | ApiProvider;
  readonly reasoning?: string;
  readonly text: string;
}

export interface ClassificationLabel {
  readonly description?: string;
  readonly id: string;
  readonly label: string;
}

export interface ClassificationScore {
  readonly id: string;
  readonly label: string;
  readonly score: number;
}

export interface AiClassifyRequest {
  readonly labels: readonly ClassificationLabel[];
  readonly model: string;
  readonly multiLabel?: boolean;
  readonly provider: ApiProvider;
  readonly signal?: AbortSignal;
  readonly text: string;
  readonly topK?: number;
}

export interface AiClassifyResponse {
  readonly backend: ExecutionBackend;
  readonly latencyMs: number;
  readonly modelId: string;
  readonly provider: 'local-webgpu' | ApiProvider;
  readonly scores: readonly ClassificationScore[];
  readonly topLabel: ClassificationScore;
}

export interface RemoteModelInfo {
  readonly capabilities?: readonly string[];
  readonly displayName: string;
  readonly id: string;
}

export interface AiModelsResponse {
  readonly error?: string;
  readonly models: readonly RemoteModelInfo[];
  readonly ok: boolean;
  readonly provider: ApiProvider;
}
