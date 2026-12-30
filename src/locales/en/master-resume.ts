import type { masterResumePt } from '../pt/master-resume';
import type { TranslationShape } from '../shape';

export const masterResumeEn = {
  title: 'Master Resume',
  activeBadge: 'Active as source of truth',
  subtitle:
    'Store all your experiences, projects, and skills in structured sections. AI analyses and edits use this profile as the factual reference to prevent hallucinations.',
  exportMarkdown: 'Markdown (.md)',
  exportPdf: 'PDF (.pdf)',
  createEditable: 'Generate Editable Version',
  saveProfile: 'Save Profile',
  savedOk: 'Master resume saved successfully.',
  markdownExported: 'Markdown exported.',
  pdfExported: 'PDF generated and downloaded in the default style.',
} as const satisfies TranslationShape<typeof masterResumePt>;
