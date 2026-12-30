import type { resumesPt } from '../pt/resumes';
import type { TranslationShape } from '../shape';

export const resumesEn = {
  backToResumes: 'Back to Resumes',
  cloneDraft: 'Clone Draft',
  compareDiff: 'View diff',
  exitDiff: 'Exit diff',
  heading: 'Resumes',
  history: 'History',
  historyClose: 'Close history',
  historyTitle: 'History ({{count}})',
  masterCard: {
    cta: 'Open Master Resume',
    description:
      'Canonical source of experiences, skills, and education used by AI as the ground truth.',
    emptyHint: 'Not configured yet — click to fill out your master profile.',
    summary: '{{experiences}} experience(s) · {{skills}} skill(s)',
    title: 'Master Resume',
  },
  newResume: 'New Resume',
  noSnapshots:
    'No snapshots saved yet. Save a version above or run an AI edit (an automatic backup is created before every change).',
  notFoundBody: 'The requested resume was not found.',
  notFoundTitle: 'Resume not found',
  restore: 'Restore',
  sameAsCurrent: 'Matches current',
  saveSnapshotNow: 'Save Snapshot Now',
  savingSnapshot: 'Saving…',
  searchPlaceholder: 'Search resume or tag…',
  snapshot: 'Snapshot',
  snapshotPlaceholder: 'Optional description (e.g. before editing summary)',
  snapshotSaved: 'Saved!',
  sourceAi: 'Before AI',
  sourceManual: 'Manual',
  sourceRestore: 'Backup',
  themesCard: {
    cta: 'Open Themes',
    description:
      'Manage Typst templates with double-mustache placeholders linked to your Master Resume.',
    summary: '{{total}} theme(s) available ({{custom}} custom)',
    title: 'Resume Themes',
  },
  viewEditor: 'Editor',
  viewPreview: 'Preview',
  viewSplit: 'Split',
} as const satisfies TranslationShape<typeof resumesPt>;
