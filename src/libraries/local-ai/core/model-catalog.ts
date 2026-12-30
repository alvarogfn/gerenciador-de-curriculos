import type { LocalDtype, LocalModelEntry, LocalModelKind } from './types';

export const MAX_LOCAL_MODEL_SIZE_MB = 4096;
export const SAFE_COMBINED_VRAM_MB = 3200;

export const LOCAL_LLM_CATALOG: readonly LocalModelEntry[] = [
  {
    allowedDtypes: ['q4f16', 'q4'],
    defaultDtype: 'q4f16',
    displayName: 'Gemma 3 270M IT (273 MB)',
    id: 'onnx-community/gemma-3-270m-it-ONNX',
    kind: 'llm',
    license: 'Gemma Terms',
    notes: 'Ultrarrápido e mínimo consumo de VRAM.',
    sizeMb: 273,
    tier: 'light',
  },
  {
    allowedDtypes: ['q4', 'q4f16'],
    defaultDtype: 'q4',
    displayName: 'Qwen3.5 0.8B (~570 MB)',
    id: 'onnx-community/Qwen3.5-0.8B-ONNX',
    kind: 'llm',
    license: 'Apache-2.0',
    notes: 'Abaixo do teto mobile; modo non-thinking padrão.',
    sizeMb: 570,
    tier: 'light',
  },
  {
    allowedDtypes: ['q4'],
    defaultDtype: 'q4',
    displayName: 'Gemma 3 1B IT (880 MB)',
    id: 'onnx-community/gemma-3-1b-it-ONNX',
    kind: 'llm',
    license: 'Gemma Terms',
    notes: 'Padrão equilibrado para uso diário em WebGPU.',
    sizeMb: 880,
    tier: 'balanced',
  },
  {
    allowedDtypes: ['q4f16'],
    defaultDtype: 'q4f16',
    displayName: 'Qwen3 1.7B (1,43 GB)',
    id: 'onnx-community/Qwen3-1.7B-ONNX',
    kind: 'llm',
    license: 'Apache-2.0',
    notes: 'Suporte a reasoning_content padronizado.',
    sizeMb: 1464,
    tier: 'balanced',
  },
  {
    allowedDtypes: ['q4f16'],
    defaultDtype: 'q4f16',
    displayName: 'Qwen3.5 2B (~1,50 GB)',
    id: 'onnx-community/Qwen3.5-2B-ONNX',
    kind: 'llm',
    license: 'Apache-2.0',
    notes: 'Janela de 32K tokens em WebGPU.',
    sizeMb: 1536,
    tier: 'balanced',
  },
  {
    allowedDtypes: ['q4f16'],
    defaultDtype: 'q4f16',
    displayName: 'LFM3 1.7B (~1,60 GB)',
    id: 'onnx-community/LFM3-1.7B-ONNX',
    kind: 'llm',
    license: 'LFM Open',
    notes: 'Alto throughput em contextos longos.',
    sizeMb: 1638,
    tier: 'balanced',
  },
  {
    allowedDtypes: ['q4f16', 'q4'],
    defaultDtype: 'q4f16',
    displayName: 'Llama 3.2 3B Instruct (~2,41 GB)',
    id: 'onnx-community/Llama-3.2-3B-Instruct-ONNX',
    kind: 'llm',
    license: 'Llama 3.2',
    notes: 'Pesos particionados compatíveis com limite D3D12.',
    sizeMb: 2468,
    tier: 'heavy',
  },
  {
    allowedDtypes: ['q4f16', 'q4'],
    defaultDtype: 'q4f16',
    displayName: 'Qwen3.5 4B Texto (~2,81 GB)',
    id: 'onnx-community/Qwen3.5-4B-ONNX',
    kind: 'llm',
    license: 'Apache-2.0',
    notes: 'Forte raciocínio multilíngue PT/EN até 4 GB.',
    sizeMb: 2877,
    tier: 'heavy',
  },
  {
    allowedDtypes: ['q4f16'],
    defaultDtype: 'q4f16',
    displayName: 'Phi-4 Mini Instruct GQA (~3,07 GB)',
    forbiddenDtypes: ['q4'],
    id: 'onnx-community/Phi-4-mini-instruct-ONNX-GQA',
    kind: 'llm',
    license: 'MIT',
    notes: 'Somente q4f16 (~3,07 GB). Variante q4 (~4,53 GB) excede o teto de 4 GB.',
    sizeMb: 3144,
    tier: 'heavy',
  },
];

export const LOCAL_CLASSIFIER_CATALOG: readonly LocalModelEntry[] = [
  {
    allowedDtypes: ['q8'],
    defaultDtype: 'q8',
    displayName: 'Multilingual MiniLM L12 (~118 MB)',
    id: 'Xenova/paraphrase-multilingual-MiniLM-L12-v2',
    kind: 'classifier',
    license: 'Apache-2.0',
    notes: 'Padrão leve universal (50+ idiomas, vetores 384d).',
    sizeMb: 118,
    strategy: 'embedding-zeroshot',
    tier: 'light',
  },
  {
    allowedDtypes: ['q4f16', 'q4', 'q8', 'fp16'],
    defaultDtype: 'q4f16',
    displayName: 'EmbeddingGemma 2 Texto (157 MB)',
    id: 'onnx-community/embeddinggemma-2-ONNX',
    kind: 'classifier',
    license: 'Gemma Terms',
    notes: '140+ idiomas, 8K tokens, MRL 768→128d.',
    sizeMb: 157,
    strategy: 'embedding-zeroshot',
    supportsMatryoshka: true,
    tier: 'light',
  },
  {
    allowedDtypes: ['q8', 'q4'],
    defaultDtype: 'q8',
    displayName: 'EmbeddingGemma 300M (~300 MB)',
    forbiddenDtypes: ['fp16', 'q4f16'],
    id: 'onnx-community/embeddinggemma-300m-ONNX',
    kind: 'classifier',
    license: 'Gemma Terms',
    notes: 'PROIBIDO fp16/q4f16; use apenas q8 ou q4 com prefixo de tarefa.',
    queryPrefix: 'task: classification | query: ',
    sizeMb: 300,
    strategy: 'embedding-zeroshot',
    supportsMatryoshka: true,
    tier: 'light',
  },
  {
    allowedDtypes: ['q4f16', 'fp16'],
    defaultDtype: 'q4f16',
    displayName: 'Qwen3 Embedding 0.6B (~560 MB)',
    id: 'onnx-community/Qwen3-Embedding-0.6B-ONNX',
    kind: 'classifier',
    license: 'Apache-2.0',
    notes: 'Alta precisão multilíngue com pooling last_token e MRL.',
    sizeMb: 560,
    strategy: 'embedding-zeroshot',
    supportsMatryoshka: true,
    tier: 'balanced',
  },
  {
    allowedDtypes: ['q4f16', 'int8'],
    defaultDtype: 'int8',
    displayName: 'BGE-M3 (~568 MB)',
    id: 'onnx-community/bge-m3-ONNX',
    kind: 'classifier',
    license: 'MIT',
    notes: '100+ idiomas, 8K tokens, dispensa prefixo.',
    sizeMb: 568,
    strategy: 'embedding-zeroshot',
    tier: 'balanced',
  },
  {
    allowedDtypes: ['q4f16', 'fp16'],
    defaultDtype: 'q4f16',
    displayName: 'BGE Reranker v2 M3 (702 MB)',
    id: 'onnx-community/bge-reranker-v2-m3-ONNX',
    kind: 'classifier',
    license: 'Apache-2.0',
    notes: 'Cross-encoder de alta precisão entre vaga e currículo.',
    sizeMb: 702,
    strategy: 'cross-encoder',
    tier: 'balanced',
  },
  {
    allowedDtypes: ['q4', 'int8'],
    defaultDtype: 'q4',
    displayName: 'Qwen3 Reranker 0.6B (995 MB)',
    id: 'onnx-community/Qwen3-Reranker-0.6B-ONNX',
    kind: 'classifier',
    license: 'Apache-2.0',
    notes: 'Reranker causal via logits yes/no em WebGPU.',
    sizeMb: 995,
    strategy: 'causal-reranker',
    tier: 'balanced',
  },
  {
    allowedDtypes: ['q4'],
    defaultDtype: 'q4',
    displayName: 'Qwen3 Reranker 4B (~3,30 GB)',
    forbiddenDtypes: ['q8'],
    id: '0xmiracle/Qwen3-Reranker-4B-ONNX',
    kind: 'classifier',
    license: 'Apache-2.0',
    notes: 'Somente q4 (~3,30 GB). Variante q8 excede o limite de 4 GB.',
    sizeMb: 3379,
    strategy: 'causal-reranker',
    tier: 'heavy',
  },
];

export const DEFAULT_LOCAL_LLM_ID = 'onnx-community/gemma-3-1b-it-ONNX';
export const DEFAULT_LOCAL_CLASSIFIER_ID = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';

export function getLocalModelById(kind: LocalModelKind, modelId: string): LocalModelEntry | null {
  const catalog = kind === 'llm' ? LOCAL_LLM_CATALOG : LOCAL_CLASSIFIER_CATALOG;
  return catalog.find((entry) => entry.id === modelId) ?? null;
}

export function resolveSafeDtype(entry: LocalModelEntry, requested?: LocalDtype): LocalDtype {
  if (
    requested &&
    entry.allowedDtypes.includes(requested) &&
    !entry.forbiddenDtypes?.includes(requested)
  ) {
    return requested;
  }
  return entry.defaultDtype;
}

export function requiresMutualEviction(llmModelId: string, classifierModelId: string): boolean {
  const llm = getLocalModelById('llm', llmModelId);
  const classifier = getLocalModelById('classifier', classifierModelId);
  if (!llm || !classifier) return false;
  return llm.sizeMb + classifier.sizeMb > SAFE_COMBINED_VRAM_MB;
}

export function estimateCombinedVramMb(
  llmEnabled: boolean,
  llmModelId: string,
  classifierEnabled: boolean,
  classifierModelId: string,
): number {
  const llmMb = llmEnabled ? (getLocalModelById('llm', llmModelId)?.sizeMb ?? 0) : 0;
  const classifierMb = classifierEnabled
    ? (getLocalModelById('classifier', classifierModelId)?.sizeMb ?? 0)
    : 0;
  return llmMb + classifierMb;
}
