import { create } from 'zustand';
import type { ApiKeyStorageMode, OpencodeTransportMode } from '@/types/domain';

const SETTINGS_STORAGE_KEY = 'curriculo-typst:settings:v1';
const API_KEY_STORAGE_KEY = 'curriculo-typst:opencode-key';

export interface SettingsState {
  apiKey: string;
  apiKeyStorageMode: ApiKeyStorageMode;
  clearApiKey: () => void;
  codingModel: string;
  customProxyUrl: string;
  decisionModel: string;
  directBaseUrl: string;
  focusedJobId: null | string;
  llmModel: string;
  setApiKey: (key: string) => void;
  setApiKeyStorageMode: (mode: ApiKeyStorageMode) => void;
  setCodingModel: (model: string) => void;
  setCustomProxyUrl: (url: string) => void;
  setDecisionModel: (model: string) => void;
  setDirectBaseUrl: (url: string) => void;
  setFocusedJobId: (jobId: null | string) => void;
  setLlmModel: (model: string) => void;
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

function safeGetStorage(type: 'local' | 'session'): null | Storage {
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

function loadApiKey(mode: ApiKeyStorageMode): string {
  const storage = safeGetStorage(mode);
  return storage?.getItem(API_KEY_STORAGE_KEY) ?? '';
}

function persistApiKey(mode: ApiKeyStorageMode, key: string): void {
  const session = safeGetStorage('session');
  const local = safeGetStorage('local');
  session?.removeItem(API_KEY_STORAGE_KEY);
  local?.removeItem(API_KEY_STORAGE_KEY);
  if (key.trim()) {
    safeGetStorage(mode)?.setItem(API_KEY_STORAGE_KEY, key.trim());
  }
}

const initial = loadSettings();

export const useSettingsStore = create<SettingsState>((set, get) => {
  const persist = () => {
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

  return {
    ...initial,
    apiKey: loadApiKey(initial.apiKeyStorageMode),
    clearApiKey: () => {
      persistApiKey(get().apiKeyStorageMode, '');
      set({ apiKey: '' });
    },
    setApiKey: (key) => {
      persistApiKey(get().apiKeyStorageMode, key);
      set({ apiKey: key.trim() });
    },
    setApiKeyStorageMode: (mode) => {
      const currentKey = get().apiKey;
      persistApiKey(mode, currentKey);
      set({ apiKeyStorageMode: mode });
      persist();
    },
    setCodingModel: (codingModel) => {
      set({ codingModel });
      persist();
    },
    setCustomProxyUrl: (customProxyUrl) => {
      set({ customProxyUrl });
      persist();
    },
    setDecisionModel: (decisionModel) => {
      set({ decisionModel });
      persist();
    },
    setDirectBaseUrl: (directBaseUrl) => {
      set({ directBaseUrl });
      persist();
    },
    setFocusedJobId: (focusedJobId) => {
      set({ focusedJobId });
      persist();
    },
    setLlmModel: (llmModel) => {
      set({ llmModel });
      persist();
    },
    setTransportMode: (transportMode) => {
      set({ transportMode });
      persist();
    },
  };
});
