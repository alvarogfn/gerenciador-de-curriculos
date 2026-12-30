import { useCallback, useEffect, useState } from 'react';
import { getLocalAiRuntime } from '../core/local-orchestrator';
import type { LocalDownloadState, LocalModelKind } from '../core/types';

export interface UseLocalModelDownloadResult {
  readonly cancel: () => void;
  readonly clearCache: (modelId: string) => Promise<void>;
  readonly error: null | string;
  readonly progressPercent: number;
  readonly start: (modelId: string) => Promise<void>;
  readonly state: LocalDownloadState;
  readonly status: LocalDownloadState['status'];
}

export function useLocalModelDownload(kind: LocalModelKind): UseLocalModelDownloadResult {
  const [state, setState] = useState<LocalDownloadState>(() =>
    typeof window !== 'undefined'
      ? getLocalAiRuntime().getDownloadState(kind)
      : {
          cachedModelIds: [],
          error: null,
          loadedBytes: 0,
          loadedModelId: null,
          modelId: null,
          progressPercent: 0,
          status: 'idle',
          totalBytes: 0,
        },
  );

  useEffect(() => {
    const runtime = getLocalAiRuntime();
    return runtime.subscribeDownload(kind, setState);
  }, [kind]);

  const start = useCallback(
    async (modelId: string) => {
      await getLocalAiRuntime().startDownload(kind, modelId);
    },
    [kind],
  );

  const cancel = useCallback(() => {
    getLocalAiRuntime().cancelDownload(kind);
  }, [kind]);

  const clearCache = useCallback(
    async (modelId: string) => {
      await getLocalAiRuntime().clearCache(kind, modelId);
    },
    [kind],
  );

  return {
    cancel,
    clearCache,
    error: state.error,
    progressPercent: state.progressPercent,
    start,
    state,
    status: state.status,
  };
}
