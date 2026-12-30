import type { masterResumePt } from '../pt/master-resume';
import type { TranslationShape } from '../shape';

export const masterResumeEn = {
  activeBadge: 'Active as source of truth',
  createEditable: 'Generate Editable Version',
  exportMarkdown: 'Markdown (.md)',
  exportPdf: 'PDF (.pdf)',
  markdownExported: 'Markdown exported.',
  pdfExported: 'PDF generated and downloaded in the default style.',
  savedOk: 'Master resume saved successfully.',
  saveProfile: 'Save Profile',
  subtitle:
    'Store all your experiences, projects, and skills in structured sections. AI analyses and edits use this profile as the factual reference to prevent hallucinations.',
  title: 'Master Resume',
} as const satisfies TranslationShape<typeof masterResumePt>;
