import type { jobsPt } from '../pt/jobs';
import type { TranslationShape } from '../shape';

export const jobsEn = {
  heading: 'Jobs',
  newJob: 'New Job',
  searchPlaceholder: 'Filter by title, company, or status…',
  allStatuses: 'All',
  frozen: 'Frozen',
  frozenBannerTitle: 'Application frozen with linked resume',
  frozenBannerPaused: 'Match evaluations are paused.',
  removedResume: 'Removed resume',
  analyzeResumes: 'Analyze Resumes',
  analyzing: 'Analyzing…',
  evaluationPaused: 'Evaluation paused',
  bestMatch: 'Best match: {{score}}%',
  rankingTitle: 'Match Ranking (%)',
  recalculateAll: 'Recalculate All',
  evaluate: 'Evaluate',
  reports: 'Reports',
  link: 'Link',
  linked: 'Linked',
  unlink: 'Unlink',
  tailorResume: 'Tailor Resume',
  notEvaluated: 'Not evaluated',
  gaps: 'Gaps:',
  linkModalTitle: 'Link resume and freeze job',
  linkModalDescription: 'Link "{{resume}}" to job "{{job}}" ({{company}})?',
  linkModalWarning:
    'After linking, the job will be frozen and new match evaluations will be blocked to prevent waste. If linked by mistake, you can unlink it later.',
  linkModalConfirm: 'Link and freeze',
  unlinkModalTitle: 'Unlink resume from job',
  unlinkModalDescription: 'Unlink the submitted resume from job "{{job}}" ({{company}})?',
  unlinkModalWarning:
    'After unlinking, the job will be unfrozen and allow AI match evaluations again.',
  unlinkModalConfirm: 'Unlink',
  empty: 'No jobs found.',
} as const satisfies TranslationShape<typeof jobsPt>;
