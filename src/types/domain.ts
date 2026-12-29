export type ApplicationStatus =
  | 'saved' // Salva / Interesse
  | 'tailoring' // Adaptando currículo
  | 'applied' // Candidatura enviada
  | 'interview' // Em entrevista
  | 'offer' // Proposta recebida
  | 'rejected' // Encerrada / Rejeitada
  | 'archived'; // Arquivada

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; colorClass: string; dotClass: string }
> = {
  saved: {
    label: 'Salva',
    colorClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
  },
  tailoring: {
    label: 'Adaptando',
    colorClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  applied: {
    label: 'Enviada',
    colorClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  interview: {
    label: 'Entrevista',
    colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  offer: {
    label: 'Proposta',
    colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  rejected: {
    label: 'Encerrada',
    colorClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  archived: {
    label: 'Arquivada',
    colorClass: 'bg-stone-100 text-stone-600 border-stone-200',
    dotClass: 'bg-stone-400',
  },
};

export interface ResumeDocument {
  id: string; // crypto.randomUUID()
  title: string;
  fileName: string; // ex: "curriculo-backend-senior.typ"
  sourceFormat: 'typst' | 'pdf' | 'docx' | 'markdown' | 'text';
  typstCode: string; // Fonte .typ editável (vazio se apenas esboço bruto)
  plainTextCache: string; // Texto extraído p/ classificador e embeddings
  isDraftOnly: boolean; // true para esboços importados ainda sem layout Typst
  baseTemplateResumeId?: string; // Preenchido ao clonar design de outro currículo (RF-5)
  targetJobId?: string; // Preenchido quando salvo a partir do estúdio (RF-13)
  tags: string[];
  accessibilityIssuesCount: number;
  pdfAssetId?: string; // Referência à tabela binaryAssets
  createdAt: number;
  updatedAt: number;
}

export interface JobPosting {
  id: string;
  title: string;
  company: string;
  location?: string;
  url?: string;
  description: string;
  status: ApplicationStatus;
  notes?: string;
  researchReportId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ImprovementSuggestion {
  id: string;
  category: 'keyword' | 'experience' | 'metrics' | 'structure' | 'accessibility';
  severity: 'high' | 'medium' | 'low';
  title: string;
  rationale: string;
  suggestedPrompt: string; // Clique rápido envia ao prompt do editor (RF-6/RF-11)
}

export interface MatchEvaluation {
  id: string; // `${jobId}::${resumeId}`
  jobId: string;
  resumeId: string;
  resumeContentHash: string; // SHA-256 do conteúdo para invalidar cache
  scorePercent: number; // 0 a 100
  breakdown: {
    skillsMatch: number;
    experienceMatch: number;
    seniorityMatch: number;
    domainMatch: number;
  };
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: ImprovementSuggestion[];
  modelUsed: string;
  evaluatedAt: number;
}

export interface JobResearchReport {
  id: string; // igual a jobId
  jobId: string;
  companySummary: string;
  glassdoorInsights: {
    summary: string;
    pros: string[];
    cons: string[];
    salarySignals?: string;
  };
  linkedinInsights: {
    summary: string;
    companySizeOrStage?: string;
    recentHighlights: string[];
  };
  interviewTips: {
    likelyTopics: string[];
    sampleQuestions: string[];
    preparationChecklist: string[];
  };
  sources: Array<{ title: string; url: string; snippet: string }>;
  generatedAt: number;
}

export interface BinaryAsset {
  id: string;
  mimeType: string;
  blob: Blob;
  updatedAt: number;
}

export interface StoredHandle {
  key: 'resumesDir';
  handle: FileSystemDirectoryHandle;
  folderName: string;
  updatedAt: number;
}

export type OpencodeTransportMode = 'server-proxy' | 'vite-proxy' | 'custom-proxy' | 'direct';
export type ApiKeyStorageMode = 'session' | 'local';
