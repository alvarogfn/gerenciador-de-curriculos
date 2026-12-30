import type { matchesPt } from '../pt/matches';
import type { TranslationShape } from '../shape';

export const matchesEn = {
  title: 'Match Graph',
  subtitle:
    'Visualize connections between resumes and jobs. Click a node or edge to inspect details.',
  minimum: 'Minimum:',
  showAll: 'Show all',
  evaluating: 'Evaluating…',
  evaluatePairs: 'Evaluate {{count}} pair(s)',
  emptyTitle: 'Add at least one resume and one job to generate the graph.',
  newResume: 'New Resume',
  newJob: 'New Job',
  resumesCount: 'Resumes ({{count}})',
  jobsCount: 'Jobs ({{count}})',
  graphAria: 'Match graph between resumes and jobs',
  noConnection: 'No evaluated connection for the current filter.',
  evaluateHint: 'Click Evaluate pairs above to generate match analyses.',
  matchedKeywords: 'Matched keywords',
  missingKeywords: 'Missing keywords',
  suggestions: 'Improvement suggestions',
  frozenNotice: 'Job frozen (resume linked)',
  manage: 'Manage',
  recalculate: 'Recalculate',
  recalculateFrozenTitle: 'Unlink the resume on the job page to recalculate',
  reports: 'Reports',
  tailorResume: 'Tailor Resume',
} as const satisfies TranslationShape<typeof matchesPt>;
