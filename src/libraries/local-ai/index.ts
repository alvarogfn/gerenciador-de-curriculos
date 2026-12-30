export { probeWebGpuDevice } from './core/device-probe';
export {
  getLocalAiRuntime,
  LocalAiOrchestrator,
  setLocalAiRuntimeForTesting,
} from './core/local-orchestrator';
export {
  DEFAULT_LOCAL_CLASSIFIER_ID,
  DEFAULT_LOCAL_LLM_ID,
  estimateCombinedVramMb,
  getLocalModelById,
  LOCAL_CLASSIFIER_CATALOG,
  LOCAL_LLM_CATALOG,
  MAX_LOCAL_MODEL_SIZE_MB,
  requiresMutualEviction,
  resolveSafeDtype,
  SAFE_COMBINED_VRAM_MB,
} from './core/model-catalog';
export type {
  ILocalAiRuntime,
  LocalChatMessage,
  LocalClassificationLabel,
  LocalClassificationScore,
  LocalClassifierStrategy,
  LocalClassifyInput,
  LocalClassifyOutput,
  LocalDownloadState,
  LocalDownloadStatus,
  LocalDtype,
  LocalGenerateInput,
  LocalGenerateOutput,
  LocalHardwareTier,
  LocalModelEntry,
  LocalModelKind,
  LocalModelTier,
  WebGpuDeviceProbe,
} from './core/types';
export { useLocalModelDownload } from './react/use-local-model-download';
export type { UseLocalModelDownloadResult } from './react/use-local-model-download';
