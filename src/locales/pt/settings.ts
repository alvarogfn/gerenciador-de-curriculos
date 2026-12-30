export const settingsPt = {
  apiKeyLabel: 'API Key',
  apiProviders: {
    keyPlaceholder: 'Cole sua chave de API...',
    keyStorageLocal: 'Lembrar neste navegador (localStorage — risco XSS)',
    keyStorageSession: 'Apenas nesta sessão (sessionStorage — recomendado)',
    loadedModels: '{{count}} modelo(s) carregados dinamicamente.',
    localWarning:
      'Armazenar chaves no localStorage expõe a credencial a scripts de terceiros (XSS). Marque "Manter chave apenas para sessão" sempre que possível.',
    noKeyHint: 'Opcional se configurada via variável de ambiente no servidor.',
    providers: {
      anthropic: 'Anthropic Claude',
      gemini: 'Google Gemini',
      openai: 'OpenAI ChatGPT',
      opencode: 'OpenCode',
    },
    sessionOnlyCheckbox: 'Manter chave apenas para sessão',
    testConnection: 'Testar Conexão (0 tokens)',
    testError: 'Falha ao validar conexão com o provedor.',
    testSuccess: 'Conexão validada! {{count}} modelo(s) disponíveis.',
    title: 'Provedores de API (Encapsulados via /api/ai/*)',
    webSearchGroundingNote:
      'Pesquisa web (job-research) pode gerar cobranças adicionais por consulta no provedor (ex.: grounding).',
    webSearchLabel: 'Permitir pesquisa web (job-research)',
  },
  classifierSection: {
    apiBlockTitle: 'Configuração de Classificador via API',
    apiDisabledNotice:
      'Classificador via API desabilitado enquanto "Habilitar Classificador Local" estiver ativo.',
    localSwitcher: 'Habilitar Classificador Local',
    matryoshkaDefault: 'Completa (padrão)',
    matryoshkaLabel: 'Dimensão Matryoshka (MRL)',
    modelSelectLabel: 'Modelo Classificador Local (até 4 GB)',
    strategyLabel: 'Estratégia',
    title: 'Classificador & Ranqueamento',
  },
  diagnostics: {
    maxBuffer: 'Max Buffer',
    memory: 'Memória',
    mutualEvictionWarning:
      'VRAM combinada estimada ({{size}} MB) excede 3200 MB. O orquestrador fará descarga mútua automática (dispose) antes de alternar entre LLM e Classificador.',
    persistentStorageBtn: 'Armazenamento persistente',
    persistentStorageDenied: 'Armazenamento persistente não concedido pelo navegador.',
    persistentStorageGranted: 'Ativado no navegador.',
    shaderF16: 'shader-f16',
    storageQuota: 'Quota de disco',
    tier: 'Perfil recomendado',
    tiers: {
      balanced: 'Equilibrado',
      heavy: 'Pesado (até 4 GB)',
      light: 'Leve',
      unavailable: 'WebGPU indisponível',
    },
    title: 'Diagnóstico WebGPU e Armazenamento',
    unavailableBanner:
      'WebGPU indisponível neste navegador/contexto. Não há fallback WASM: os switchers locais estão desabilitados e o app segue operando normalmente pelas rotas /api/ai/*.',
    vendor: 'Fabricante GPU',
    vramEstimate: 'VRAM combinada estimada',
    webgpuAvailable: 'WebGPU disponível',
    webgpuUnavailable: 'WebGPU indisponível',
  },
  download: {
    bannerInitializing: 'Inicializando modelo local ({{model}}) em WebGPU…',
    bannerLabel: 'Baixando modelo local ({{model}}): {{progress}}%',
    cancelBtn: 'Cancelar',
    clearCacheBtn: 'Limpar Cache',
    downloadBtn: 'Baixar',
    optionTags: {
      cached: 'Baixado',
      inUse: 'Em uso',
    },
    status: {
      cached: 'Baixado',
      cancelled: 'Cancelado',
      downloading: 'Baixando… {{progress}}%',
      error: 'Erro',
      idle: 'Não baixado',
      initializing: 'Inicializando WebGPU…',
      ready: 'Em uso (WebGPU)',
    },
    tierGroups: {
      balanced: 'Equilibrado (0,5–2 GB)',
      heavy: 'Pesado (2–4 GB máx.)',
      light: 'Leve (até ~600 MB)',
    },
  },
  llmSection: {
    apiBlockTitle: 'Configuração de LLM via API',
    apiDisabledNotice:
      'LLM via API desabilitado enquanto "Habilitar LLM local" estiver ativo. Chamadas cloud em andamento são canceladas automaticamente.',
    localSwitcher: 'Habilitar LLM local',
    modelSelectLabel: 'Modelo LLM Local (até 4 GB)',
    researchDisabledWarning:
      'Pesquisa web (job-research) fica indisponível enquanto o LLM local estiver ativado.',
    title: 'LLM (Geração & Edição)',
  },
  localFolder: {
    connectBtn: 'Conectar Pasta Local',
    connected: 'Conectado: {{folder}}',
    description:
      'Conecte uma pasta local para sincronizar arquivos .typ/.pdf ou exporte/importe backups JSON da biblioteca.',
    reconnectBtn: 'Reconectar Pasta',
    title: 'Armazenamento, Pasta Local & Backup',
    unsupported: 'Seu navegador usa modo de download direto.',
  },
  modelIdLabel: 'ID do modelo (editável ou dinâmico)',
  pageSubtitle:
    'Provedores cloud, inferência local WebGPU (até 4 GB), pasta local e backups em um só lugar.',
  providerLabel: 'Provedor',
  save: 'Salvar configurações',
  title: 'Configurações',
} as const;
