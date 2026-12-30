import type { tailorPt } from '../pt/tailor';
import type { TranslationShape } from '../shape';

export const tailorEn = {
  title: 'Tailor Studio: {{job}}',
  baseLabel: 'Base: {{resume}}',
  baseResume: 'Base resume',
  jobDescription: 'Job Description',
  matchedKeywords: 'Matched keywords',
  missingKeywords: 'Missing keywords',
  suggestions: 'Clickable suggestions',
  compileAndSave: 'Compile and Save',
  compilingAndSaving: 'Compiling and Saving…',
  notFoundTitle: 'Job not found',
  notFoundBody: 'Return to the main dashboard and select a saved job to open the Studio.',
  backToDashboard: 'Back to Dashboard',
} as const satisfies TranslationShape<typeof tailorPt>;
