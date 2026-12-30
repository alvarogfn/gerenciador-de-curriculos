import type { matchesPt } from '../pt/matches';
import type { TranslationShape } from '../shape';

export const matchesEn = {
  emptyTitle: 'Add at least one resume and one job to generate the graph.',
  evaluateHint: 'Click Evaluate pairs above to generate match analyses.',
  evaluatePairs: 'Evaluate {{count}} pair(s)',
  evaluating: 'Evaluating…',
  frozenNotice: 'Job frozen (resume linked)',
  graphAria: 'Match graph between resumes and jobs',
  jobsCount: 'Jobs ({{count}})',
  manage: 'Manage',
  matchedKeywords: 'Matched keywords',
  minimum: 'Minimum:',
  missingKeywords: 'Missing keywords',
  newJob: 'New Job',
  newResume: 'New Resume',
  noConnection: 'No evaluated connection for the current filter.',
  recalculate: 'Recalculate',
  recalculateFrozenTitle: 'Unlink the resume on the job page to recalculate',
  reports: 'Reports',
  resumesCount: 'Resumes ({{count}})',
  showAll: 'Show all',
  subtitle:
    'Visualize connections between resumes and jobs. Click a node or edge to inspect details.',
  suggestions: 'Improvement suggestions',
  tailorResume: 'Tailor Resume',
  title: 'Match Graph',
} as const satisfies TranslationShape<typeof matchesPt>;
