import type { jobsPt } from '../pt/jobs';
import type { TranslationShape } from '../shape';

export const jobsEn = {
  allStatuses: 'All',
  analyzeResumes: 'Analyze Resumes',
  analyzing: 'Analyzing…',
  bestMatch: 'Best match: {{score}}%',
  empty: 'No jobs found.',
  evaluate: 'Evaluate',
  evaluationPaused: 'Evaluation paused',
  frozen: 'Frozen',
  frozenBannerPaused: 'Match evaluations are paused.',
  frozenBannerTitle: 'Application frozen with linked resume',
  gaps: 'Gaps:',
  heading: 'Jobs',
  link: 'Link',
  linked: 'Linked',
  linkModalConfirm: 'Link and freeze',
  linkModalDescription: 'Link "{{resume}}" to job "{{job}}" ({{company}})?',
  linkModalTitle: 'Link resume and freeze job',
  linkModalWarning:
    'After linking, the job will be frozen and new match evaluations will be blocked to prevent waste. If linked by mistake, you can unlink it later.',
  newJob: 'New Job',
  notEvaluated: 'Not evaluated',
  rankingTitle: 'Match Ranking (%)',
  recalculateAll: 'Recalculate All',
  removedResume: 'Removed resume',
  reports: 'Reports',
  searchPlaceholder: 'Filter by title, company, or status…',
  tailorResume: 'Tailor Resume',
  unlink: 'Unlink',
  unlinkModalConfirm: 'Unlink',
  unlinkModalDescription: 'Unlink the submitted resume from job "{{job}}" ({{company}})?',
  unlinkModalTitle: 'Unlink resume from job',
  unlinkModalWarning:
    'After unlinking, the job will be unfrozen and allow AI match evaluations again.',
} as const satisfies TranslationShape<typeof jobsPt>;
