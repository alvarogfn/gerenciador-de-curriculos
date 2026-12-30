import type { settingsPt } from '../pt/settings';
import type { TranslationShape } from '../shape';

export const settingsEn = {
  apiKeyLabel: 'API Key',
  apiProviders: {
    keyPlaceholder: 'Paste your API key...',
    keyStorageLocal: 'Remember in this browser (localStorage — XSS risk)',
    keyStorageSession: 'This session only (sessionStorage — recommended)',
    loadedModels: '{{count}} model(s) loaded dynamically.',
    localWarning:
      'Storing keys in localStorage exposes credentials to third-party scripts (XSS). Keep "Keep keys for this session only" checked whenever possible.',
    noKeyHint: 'Optional if configured via server environment variable.',
    providers: {
      anthropic: 'Anthropic Claude',
      gemini: 'Google Gemini',
      openai: 'OpenAI ChatGPT',
      opencode: 'OpenCode',
    },
    sessionOnlyCheckbox: 'Keep keys for this session only',
    testConnection: 'Test Connection (0 tokens)',
    testError: 'Failed to validate provider connection.',
    testSuccess: 'Connection verified! {{count}} model(s) available.',
    title: 'API Providers (Encapsulated via /api/ai/*)',
    webSearchGroundingNote:
      'Web search (job-research) may incur additional per-query billing on the provider (e.g., grounding).',
    webSearchLabel: 'Allow web search (job-research)',
  },
  classifierSection: {
    apiBlockTitle: 'API Classifier Configuration',
    apiDisabledNotice: 'API classifier is disabled while "Enable Local Classifier" is active.',
    localSwitcher: 'Enable Local Classifier',
    matryoshkaDefault: 'Full (default)',
    matryoshkaLabel: 'Matryoshka Dimension (MRL)',
    modelSelectLabel: 'Local Classifier Model (up to 4 GB)',
    strategyLabel: 'Strategy',
    title: 'Classifier & Ranking',
  },
  diagnostics: {
    maxBuffer: 'Max Buffer',
    memory: 'Memory',
    mutualEvictionWarning:
      'Estimated combined VRAM ({{size}} MB) exceeds 3200 MB. The orchestrator will mutually dispose models before switching between LLM and Classifier.',
    persistentStorageBtn: 'Persistent storage',
    persistentStorageDenied: 'Persistent storage was not granted by the browser.',
    persistentStorageGranted: 'Enabled in browser.',
    shaderF16: 'shader-f16',
    storageQuota: 'Disk quota',
    tier: 'Recommended tier',
    tiers: {
      balanced: 'Balanced',
      heavy: 'Heavy (up to 4 GB)',
      light: 'Light',
      unavailable: 'WebGPU unavailable',
    },
    title: 'WebGPU & Storage Diagnostics',
    unavailableBanner:
      'WebGPU is unavailable in this browser/context. There is no WASM fallback: local switchers are disabled and the app continues running normally via /api/ai/*.',
    vendor: 'GPU Vendor',
    vramEstimate: 'Estimated combined VRAM',
    webgpuAvailable: 'WebGPU available',
    webgpuUnavailable: 'WebGPU unavailable',
  },
  download: {
    bannerInitializing: 'Initializing local model ({{model}}) in WebGPU…',
    bannerLabel: 'Downloading local model ({{model}}): {{progress}}%',
    cancelBtn: 'Cancel',
    clearCacheBtn: 'Clear Cache',
    downloadBtn: 'Download',
    optionTags: {
      cached: 'Downloaded',
      inUse: 'In use',
    },
    status: {
      cached: 'Downloaded',
      cancelled: 'Cancelled',
      downloading: 'Downloading… {{progress}}%',
      error: 'Error',
      idle: 'Not loaded',
      initializing: 'Initializing WebGPU…',
      ready: 'In use (WebGPU)',
    },
    tierGroups: {
      balanced: 'Balanced (0.5–2 GB)',
      heavy: 'Heavy (2–4 GB max)',
      light: 'Light (up to ~600 MB)',
    },
  },
  llmSection: {
    apiBlockTitle: 'API LLM Configuration',
    apiDisabledNotice:
      'API LLM is disabled while "Enable Local LLM" is active. In-flight cloud requests are cancelled automatically.',
    localSwitcher: 'Enable Local LLM',
    modelSelectLabel: 'Local LLM Model (up to 4 GB)',
    researchDisabledWarning:
      'Web research (job-research) is unavailable while local LLM is enabled.',
    title: 'LLM (Generation & Editing)',
  },
  localFolder: {
    connectBtn: 'Connect Local Folder',
    connected: 'Connected: {{folder}}',
    description:
      'Connect a local folder to sync .typ/.pdf files or export/import JSON library backups.',
    reconnectBtn: 'Reconnect Folder',
    title: 'Storage, Local Folder & Backup',
    unsupported: 'Your browser uses direct download mode.',
  },
  modelIdLabel: 'Model ID (editable or dynamic)',
  pageSubtitle:
    'Cloud providers, local WebGPU inference (up to 4 GB), local folder, and backups in one place.',
  providerLabel: 'Provider',
  save: 'Save settings',
  title: 'Settings',
} as const satisfies TranslationShape<typeof settingsPt>;
