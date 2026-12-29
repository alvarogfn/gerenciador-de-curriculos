import { create } from 'zustand';
import type { ApiKeyStorageMode, OpencodeTransportMode } from '@/types/domain';

const SETTINGS_STORAGE_KEY = 'curriculo-typst:settings:v1';
const API_KEY_STORAGE_KEY = 'curriculo-typst:opencode-key';

export interface SettingsState {
  apiKey: string;
  apiKeyStorageMode: ApiKeyStorageMode;
  transportMode: OpencodeTransportMode;
  customProxyUrl: string;
  directBaseUrl: string;
  decisionModel: string;
  llmModel: string;
  codingModel: string;
  focusedJobId: string | null;
  setApiKey: (key: string) => void;
  setApiKeyStorageMode: (mode: ApiKeyStorageMode) => void;
  setTransportMode: (mode: OpencodeTransportMode) => void;
  setCustomProxyUrl: (url: string) => void;
  setDirectBaseUrl: (url: string) => void;
  setDecisionModel: (model: string) => void;
  setLlmModel: (model: string) => void;
  setCodingModel: (model: string) => void;
  setFocusedJobId: (jobId: string | null) => void;
  clearApiKey: () => void;
}

interface PersistedSettings {
  apiKeyStorageMode: ApiKeyStorageMode;
  transportMode: OpencodeTransportMode;
  customProxyUrl: string;
  directBaseUrl: string;
  decisionModel: string;
  llmModel: string;
  codingModel: string;
  focusedJobId: string | null;
}

const DEFAULT_SETTINGS: PersistedSettings = {
  apiKeyStorageMode: 'session',
  transportMode: 'server-proxy',
  customProxyUrl: '',
  directBaseUrl: 'https://opencode.ai',
  decisionModel: 'jev-1.16',
  llmModel: 'gpt-5.4-mini',
  codingModel: 'claude-sonnet-5-5',
  focusedJobId: null,
};

function safeGetStorage(type: 'local' | 'session'): Storage | null {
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
      transportMode: s.transportMode,
      customProxyUrl: s.customProxyUrl,
      directBaseUrl: s.directBaseUrl,
      decisionModel: s.decisionModel,
      llmModel: s.llmModel,
      codingModel: s.codingModel,
      focusedJobId: s.focusedJobId,
    });
  };

  return {
    ...initial,
    apiKey: loadApiKey(initial.apiKeyStorageMode),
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
    setTransportMode: (transportMode) => {
      set({ transportMode });
      persist();
    },
    setCustomProxyUrl: (customProxyUrl) => {
      set({ customProxyUrl });
      persist();
    },
    setDirectBaseUrl: (directBaseUrl) => {
      set({ directBaseUrl });
      persist();
    },
    setDecisionModel: (decisionModel) => {
      set({ decisionModel });
      persist();
    },
    setLlmModel: (llmModel) => {
      set({ llmModel });
      persist();
    },
    setCodingModel: (codingModel) => {
      set({ codingModel });
      persist();
    },
    setFocusedJobId: (focusedJobId) => {
      set({ focusedJobId });
      persist();
    },
    clearApiKey: () => {
      persistApiKey(get().apiKeyStorageMode, '');
      set({ apiKey: '' });
    },
  };
});
