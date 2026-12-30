export type ApplicationStatus =
  | 'applied' // Candidatura enviada
  | 'archived' // Arquivada
  | 'interview' // Em entrevista
  | 'offer' // Proposta recebida
  | 'rejected' // Encerrada / Rejeitada
  | 'saved' // Salva / Interesse
  | 'tailoring'; // Adaptando currículo

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { colorClass: string; dotClass: string; label: string }
> = {
  applied: {
    colorClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-500',
    label: 'Enviada',
  },
  archived: {
    colorClass: 'bg-stone-100 text-stone-600 border-stone-200',
    dotClass: 'bg-stone-400',
    label: 'Arquivada',
  },
  interview: {
    colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    label: 'Entrevista',
  },
  offer: {
    colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
    label: 'Proposta',
  },
  rejected: {
    colorClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500',
    label: 'Encerrada',
  },
  saved: {
    colorClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
    label: 'Salva',
  },
  tailoring: {
    colorClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-500',
    label: 'Adaptando',
  },
};

export interface ResumeDocument {
  accessibilityIssuesCount: number;
  baseTemplateResumeId?: string; // Preenchido ao clonar design de outro currículo (RF-5)
  createdAt: number;
  fileName: string; // ex: "curriculo-backend-senior.typ"
  id: string; // crypto.randomUUID()
  isDraftOnly: boolean; // true para esboços importados ainda sem layout Typst
  pdfAssetId?: string; // Referência à tabela binaryAssets
  plainTextCache: string; // Texto extraído p/ classificador e embeddings
  sourceFormat: 'docx' | 'markdown' | 'pdf' | 'text' | 'typst';
  tags: string[];
  targetJobId?: string; // Preenchido quando salvo a partir do estúdio (RF-13)
  title: string;
  typstCode: string; // Fonte .typ editável (vazio se apenas esboço bruto)
  updatedAt: number;
}

export interface JobPosting {
  appliedAt?: number;
  appliedResumeId?: string;
  company: string;
  createdAt: number;
  description: string;
  id: string;
  location?: string;
  notes?: string;
  researchReportId?: string;
  status: ApplicationStatus;
  title: string;
  updatedAt: number;
  url?: string;
}

export interface ImprovementSuggestion {
  category: 'accessibility' | 'experience' | 'keyword' | 'metrics' | 'structure';
  id: string;
  rationale: string;
  severity: 'high' | 'low' | 'medium';
  suggestedPrompt: string; // Clique rápido envia ao prompt do editor (RF-6/RF-11)
  title: string;
}

export interface MatchEvaluation {
  breakdown: {
    domainMatch: number;
    experienceMatch: number;
    seniorityMatch: number;
    skillsMatch: number;
  };
  evaluatedAt: number;
  id: string; // `${jobId}::${resumeId}`
  jobId: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  modelUsed: string;
  resumeContentHash: string; // SHA-256 do conteúdo para invalidar cache
  resumeId: string;
  scorePercent: number; // 0 a 100
  suggestions: ImprovementSuggestion[];
}

export interface JobResearchReport {
  companySummary: string;
  generatedAt: number;
  glassdoorInsights: {
    cons: string[];
    pros: string[];
    salarySignals?: string;
    summary: string;
  };
  id: string; // igual a jobId
  interviewTips: {
    likelyTopics: string[];
    preparationChecklist: string[];
    sampleQuestions: string[];
  };
  jobId: string;
  linkedinInsights: {
    companySizeOrStage?: string;
    recentHighlights: string[];
    summary: string;
  };
  sources: Array<{ snippet: string; title: string; url: string }>;
}

export interface BinaryAsset {
  blob: Blob;
  id: string;
  mimeType: string;
  updatedAt: number;
}

export interface StoredHandle {
  folderName: string;
  handle: FileSystemDirectoryHandle;
  key: 'resumesDir';
  updatedAt: number;
}

export interface ReviewStrength {
  category: 'domain' | 'experience' | 'keyword' | 'metrics' | 'seniority' | 'structure';
  evidence: string;
  id: string;
  title: string;
}

export interface ReviewRun {
  breakdown: {
    domainMatch: number;
    experienceMatch: number;
    seniorityMatch: number;
    skillsMatch: number;
  };
  evaluatedAt: number;
  id: string; // crypto.randomUUID()
  jobId: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  modelUsed: string;
  resumeContentHash: string;
  resumeId: string;
  scorePercent: number;
  strengths: ReviewStrength[];
  suggestions: ImprovementSuggestion[];
  usedMasterProfile: boolean;
  verdictSummary: string;
}

export type SnapshotSource = 'ai-prompt' | 'manual' | 'restore';

export interface ResumeSnapshot {
  createdAt: number;
  id: string; // crypto.randomUUID()
  label: string;
  resumeId: string;
  source: SnapshotSource;
  typstCode: string;
}

export interface MasterExperienceItem {
  bullets: string[];
  company: string;
  id: string;
  period: string;
  role: string;
  technologies: string;
}

export interface MasterEducationItem {
  degree: string;
  highlights: string[];
  id: string;
  institution: string;
  location: string;
  period: string;
}

export interface MasterProjectItem {
  bullets: string[];
  id: string;
  link: string;
  name: string;
  period: string;
  stack: string;
}

export interface MasterArticleItem {
  id: string;
  title: string;
  url: string;
}

export interface MasterSkillGroup {
  category: string;
  id: string;
  items: string;
}

export interface MasterLanguageItem {
  id: string;
  level: string;
  name: string;
}

export interface MasterResumeProfile {
  additionalInfo: string;
  articles: MasterArticleItem[];
  education: MasterEducationItem[];
  email: string;
  experiences: MasterExperienceItem[];
  fullName: string;
  github: string;
  headline: string;
  id: 'default';
  languages: MasterLanguageItem[];
  linkedin: string;
  location: string;
  phone: string;
  projects: MasterProjectItem[];
  skills: MasterSkillGroup[];
  summary: string;
  updatedAt: number;
  website: string;
}

export type OpencodeTransportMode = 'custom-proxy' | 'direct' | 'server-proxy' | 'vite-proxy';
export type ApiKeyStorageMode = 'local' | 'session';
