import type { tailorPt } from '../pt/tailor';
import type { TranslationShape } from '../shape';

export const tailorEn = {
  backToDashboard: 'Back to Dashboard',
  baseLabel: 'Base: {{resume}}',
  baseResume: 'Base resume',
  compileAndSave: 'Compile and Save',
  compilingAndSaving: 'Compiling and Saving…',
  jobDescription: 'Job Description',
  matchedKeywords: 'Matched keywords',
  missingKeywords: 'Missing keywords',
  notFoundBody: 'Return to the main dashboard and select a saved job to open the Studio.',
  notFoundTitle: 'Job not found',
  suggestions: 'Clickable suggestions',
  title: 'Tailor Studio: {{job}}',
} as const satisfies TranslationShape<typeof tailorPt>;
