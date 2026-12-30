import { z } from 'zod';
import { create } from 'zustand';
import { API_PROVIDERS, type ApiProvider } from 'libraries/ai-gateway';
import { DEFAULT_LOCAL_CLASSIFIER_ID, DEFAULT_LOCAL_LLM_ID } from 'libraries/local-ai';
import {
  abortAllCloudClassifierRequests,
  abortAllCloudLlmRequests,
} from '@/services/ai/cloud-abort-registry';
import type { ApiKeyStorageMode, OpencodeTransportMode } from '@/types/domain';

const SETTINGS_STORAGE_KEY = 'curriculo-typst:settings:v1';
const AI_SETTINGS_STORAGE_KEY = 'curriculo-typst:ai-settings:v2';
const LEGACY_API_KEY_STORAGE_KEY = 'curriculo-typst:opencode-key';

const ApiProviderSchema = z.enum(['anthropic', 'gemini', 'openai', 'opencode']);
const StorageModeSchema = z.enum(['local', 'session']);
const MatryoshkaDimSchema = z.union([
  z.literal(128),
  z.literal(256),
  z.literal(512),
  z.literal(768),
]);

const PersistedAiSettingsSchema = z.object({
  api: z.object({
    classifierModelId: z.string(),
    classifierProvider: ApiProviderSchema,
    enableWebSearch: z.boolean(),
    llmModelId: z.string(),
    llmProvider: ApiProviderSchema,
    providerKeyStorage: z.object({
      anthropic: StorageModeSchema,
      gemini: StorageModeSchema,
      openai: StorageModeSchema,
      opencode: StorageModeSchema,
    }),
  }),
  local: z.object({
    autoWarmupOnIdle: z.boolean(),
    classifierModelId: z.string(),
    enableLocalClassifier: z.boolean(),
    enableLocalLlm: z.boolean(),
    llmModelId: z.string(),
    matryoshkaDim: MatryoshkaDimSchema.optional(),
  }),
  version: z.literal(2),
});

export type PersistedAiSettings = z.infer<typeof PersistedAiSettingsSchema>;

const DEFAULT_AI_SETTINGS: PersistedAiSettings = {
  api: {
    classifierModelId: '',
    classifierProvider: 'opencode',
    enableWebSearch: false,
    llmModelId: 'gpt-5.4-mini',
    llmProvider: 'opencode',
    providerKeyStorage: {
      anthropic: 'session',
      gemini: 'session',
      openai: 'session',
      opencode: 'session',
    },
  },
  local: {
    autoWarmupOnIdle: false,
    classifierModelId: DEFAULT_LOCAL_CLASSIFIER_ID,
    enableLocalClassifier: false,
    enableLocalLlm: false,
    llmModelId: DEFAULT_LOCAL_LLM_ID,
  },
  version: 2,
};

export interface SettingsState {
  ai: PersistedAiSettings;
  apiKey: string;
  apiKeyStorageMode: ApiKeyStorageMode;
  clearApiKey: () => void;
  clearProviderApiKey: (provider: ApiProvider) => void;
  codingModel: string;
  customProxyUrl: string;
  decisionModel: string;
  directBaseUrl: string;
  focusedJobId: null | string;
  llmModel: string;
  providerKeys: Record<ApiProvider, string>;
  setAllProvidersKeyStorage: (mode: ApiKeyStorageMode) => void;
  setApiClassifierModel: (modelId: string) => void;
  setApiClassifierProvider: (provider: ApiProvider) => void;
  setApiKey: (key: string) => void;
  setApiKeyStorageMode: (mode: ApiKeyStorageMode) => void;
  setApiLlmModel: (modelId: string) => void;
  setApiLlmProvider: (provider: ApiProvider) => void;
  setCodingModel: (model: string) => void;
  setCustomProxyUrl: (url: string) => void;
  setDecisionModel: (model: string) => void;
  setDirectBaseUrl: (url: string) => void;
  setEnableLocalClassifier: (enabled: boolean) => void;
  setEnableLocalLlm: (enabled: boolean) => void;
  setEnableWebSearch: (enabled: boolean) => void;
  setFocusedJobId: (jobId: null | string) => void;
  setLlmModel: (model: string) => void;
  setLocalAutoWarmup: (enabled: boolean) => void;
  setLocalClassifierModel: (modelId: string) => void;
  setLocalLlmModel: (modelId: string) => void;
  setMatryoshkaDim: (dim: 128 | 256 | 512 | 768 | undefined) => void;
  setProviderApiKey: (provider: ApiProvider, key: string) => void;
  setProviderKeyStorage: (provider: ApiProvider, mode: ApiKeyStorageMode) => void;
  setTransportMode: (mode: OpencodeTransportMode) => void;
  transportMode: OpencodeTransportMode;
}

interface PersistedSettings {
  apiKeyStorageMode: ApiKeyStorageMode;
  codingModel: string;
  customProxyUrl: string;
  decisionModel: string;
  directBaseUrl: string;
  focusedJobId: null | string;
  llmModel: string;
  transportMode: OpencodeTransportMode;
}

const DEFAULT_SETTINGS: PersistedSettings = {
  apiKeyStorageMode: 'session',
  codingModel: 'claude-sonnet-5-5',
  customProxyUrl: '',
  decisionModel: 'jev-1.16',
  directBaseUrl: 'https://opencode.ai',
  focusedJobId: null,
  llmModel: 'gpt-5.4-mini',
  transportMode: 'server-proxy',
};

function providerKeyStorageSlot(provider: ApiProvider): string {
  return `curriculo-typst:ai-key:${provider}`;
}

function safeGetStorage(type: ApiKeyStorageMode): null | Storage {
  if (typeof window === 'undefined') return null;
  try {
    return type === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function loadSettings(): PersistedSettings {
  const local = safeGetStorage('local');
  if (!local) return DEFAULT_SETTINGS;
  try {
    const raw = local.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<PersistedSettings>) };
    if (parsed.transportMode === 'vite-proxy') {
      parsed.transportMode = 'server-proxy';
    }
    return parsed;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: PersistedSettings): void {
  const local = safeGetStorage('local');
  if (!local) return;
  try {
    local.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

function loadAiSettings(legacy: PersistedSettings): PersistedAiSettings {
  const local = safeGetStorage('local');
  if (!local) return DEFAULT_AI_SETTINGS;
  try {
    const raw = local.getItem(AI_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_AI_SETTINGS,
        api: {
          ...DEFAULT_AI_SETTINGS.api,
          llmModelId: legacy.llmModel,
          providerKeyStorage: {
            ...DEFAULT_AI_SETTINGS.api.providerKeyStorage,
            opencode: legacy.apiKeyStorageMode,
          },
        },
      };
    }
    const parsedUnknown: unknown = JSON.parse(raw);
    const result = PersistedAiSettingsSchema.safeParse(parsedUnknown);
    if (result.success) {
      return result.data;
    }
    return DEFAULT_AI_SETTINGS;
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

function saveAiSettings(ai: PersistedAiSettings): void {
  const local = safeGetStorage('local');
  if (!local) return;
  try {
    local.setItem(AI_SETTINGS_STORAGE_KEY, JSON.stringify(ai));
  } catch {
    // ignore storage quota errors
  }
}

function loadLegacyApiKey(mode: ApiKeyStorageMode): string {
  return safeGetStorage(mode)?.getItem(LEGACY_API_KEY_STORAGE_KEY) ?? '';
}

function persistLegacyApiKey(mode: ApiKeyStorageMode, key: string): void {
  safeGetStorage('session')?.removeItem(LEGACY_API_KEY_STORAGE_KEY);
  safeGetStorage('local')?.removeItem(LEGACY_API_KEY_STORAGE_KEY);
  const trimmed = key.trim();
  if (trimmed) {
    safeGetStorage(mode)?.setItem(LEGACY_API_KEY_STORAGE_KEY, trimmed);
  }
}

function loadProviderKey(provider: ApiProvider, mode: ApiKeyStorageMode): string {
  const slot = providerKeyStorageSlot(provider);
  const fromSlot = safeGetStorage(mode)?.getItem(slot);
  if (fromSlot) return fromSlot;
  if (provider === 'opencode') {
    return loadLegacyApiKey(mode);
  }
  return '';
}

function persistProviderKey(provider: ApiProvider, mode: ApiKeyStorageMode, key: string): void {
  const slot = providerKeyStorageSlot(provider);
  safeGetStorage('session')?.removeItem(slot);
  safeGetStorage('local')?.removeItem(slot);
  const trimmed = key.trim();
  if (trimmed) {
    safeGetStorage(mode)?.setItem(slot, trimmed);
  }
  if (provider === 'opencode') {
    persistLegacyApiKey(mode, trimmed);
  }
}

function loadAllProviderKeys(ai: PersistedAiSettings): Record<ApiProvider, string> {
  const entries = API_PROVIDERS.map((provider) => [
    provider,
    loadProviderKey(provider, ai.api.providerKeyStorage[provider]),
  ]);
  return Object.fromEntries(entries) as Record<ApiProvider, string>;
}

const initialLegacy = loadSettings();
const initialAi = loadAiSettings(initialLegacy);
const initialProviderKeys = loadAllProviderKeys(initialAi);

export const useSettingsStore = create<SettingsState>((set, get) => {
  const persistLegacy = () => {
    const s = get();
    saveSettings({
      apiKeyStorageMode: s.apiKeyStorageMode,
      codingModel: s.codingModel,
      customProxyUrl: s.customProxyUrl,
      decisionModel: s.decisionModel,
      directBaseUrl: s.directBaseUrl,
      focusedJobId: s.focusedJobId,
      llmModel: s.llmModel,
      transportMode: s.transportMode,
    });
  };

  const updateAi = (updater: (current: PersistedAiSettings) => PersistedAiSettings) => {
    const next = updater(get().ai);
    saveAiSettings(next);
    set({ ai: next });
  };

  return {
    ...initialLegacy,
    ai: initialAi,
    apiKey: initialProviderKeys.opencode,
    clearApiKey: () => {
      get().clearProviderApiKey('opencode');
    },
    clearProviderApiKey: (provider) => {
      const mode = get().ai.api.providerKeyStorage[provider];
      persistProviderKey(provider, mode, '');
      set((state) => ({
        apiKey: provider === 'opencode' ? '' : state.apiKey,
        providerKeys: { ...state.providerKeys, [provider]: '' },
      }));
    },
    providerKeys: initialProviderKeys,
    setAllProvidersKeyStorage: (mode) => {
      const currentKeys = get().providerKeys;
      for (const provider of API_PROVIDERS) {
        persistProviderKey(provider, mode, currentKeys[provider]);
      }
      updateAi((curr) => ({
        ...curr,
        api: {
          ...curr.api,
          providerKeyStorage: {
            anthropic: mode,
            gemini: mode,
            openai: mode,
            opencode: mode,
          },
        },
      }));
      set({ apiKeyStorageMode: mode });
      persistLegacy();
    },
    setApiClassifierModel: (modelId) => {
      updateAi((curr) => ({ ...curr, api: { ...curr.api, classifierModelId: modelId } }));
    },
    setApiClassifierProvider: (provider) => {
      updateAi((curr) => ({ ...curr, api: { ...curr.api, classifierProvider: provider } }));
    },
    setApiKey: (key) => {
      get().setProviderApiKey('opencode', key);
    },
    setApiKeyStorageMode: (mode) => {
      get().setProviderKeyStorage('opencode', mode);
    },
    setApiLlmModel: (modelId) => {
      updateAi((curr) => ({ ...curr, api: { ...curr.api, llmModelId: modelId } }));
      set({ llmModel: modelId });
      persistLegacy();
    },
    setApiLlmProvider: (provider) => {
      updateAi((curr) => ({ ...curr, api: { ...curr.api, llmProvider: provider } }));
    },
    setCodingModel: (codingModel) => {
      set({ codingModel });
      persistLegacy();
    },
    setCustomProxyUrl: (customProxyUrl) => {
      set({ customProxyUrl });
      persistLegacy();
    },
    setDecisionModel: (decisionModel) => {
      set({ decisionModel });
      persistLegacy();
    },
    setDirectBaseUrl: (directBaseUrl) => {
      set({ directBaseUrl });
      persistLegacy();
    },
    setEnableLocalClassifier: (enabled) => {
      if (enabled) {
        abortAllCloudClassifierRequests();
      }
      updateAi((curr) => ({ ...curr, local: { ...curr.local, enableLocalClassifier: enabled } }));
    },
    setEnableLocalLlm: (enabled) => {
      if (enabled) {
        abortAllCloudLlmRequests();
      }
      updateAi((curr) => ({ ...curr, local: { ...curr.local, enableLocalLlm: enabled } }));
    },
    setEnableWebSearch: (enabled) => {
      updateAi((curr) => ({ ...curr, api: { ...curr.api, enableWebSearch: enabled } }));
    },
    setFocusedJobId: (focusedJobId) => {
      set({ focusedJobId });
      persistLegacy();
    },
    setLlmModel: (llmModel) => {
      set({ llmModel });
      updateAi((curr) => ({ ...curr, api: { ...curr.api, llmModelId: llmModel } }));
      persistLegacy();
    },
    setLocalAutoWarmup: (enabled) => {
      updateAi((curr) => ({ ...curr, local: { ...curr.local, autoWarmupOnIdle: enabled } }));
    },
    setLocalClassifierModel: (modelId) => {
      updateAi((curr) => ({ ...curr, local: { ...curr.local, classifierModelId: modelId } }));
    },
    setLocalLlmModel: (modelId) => {
      updateAi((curr) => ({ ...curr, local: { ...curr.local, llmModelId: modelId } }));
    },
    setMatryoshkaDim: (dim) => {
      updateAi((curr) => ({ ...curr, local: { ...curr.local, matryoshkaDim: dim } }));
    },
    setProviderApiKey: (provider, key) => {
      const trimmed = key.trim();
      const mode = get().ai.api.providerKeyStorage[provider];
      persistProviderKey(provider, mode, trimmed);
      set((state) => ({
        apiKey: provider === 'opencode' ? trimmed : state.apiKey,
        providerKeys: { ...state.providerKeys, [provider]: trimmed },
      }));
    },
    setProviderKeyStorage: (provider, mode) => {
      const currentKey = get().providerKeys[provider];
      persistProviderKey(provider, mode, currentKey);
      updateAi((curr) => ({
        ...curr,
        api: {
          ...curr.api,
          providerKeyStorage: { ...curr.api.providerKeyStorage, [provider]: mode },
        },
      }));
      if (provider === 'opencode') {
        set({ apiKeyStorageMode: mode });
        persistLegacy();
      }
    },
    setTransportMode: (transportMode) => {
      set({ transportMode });
      persistLegacy();
    },
  };
});
