import type { resumesPt } from '../pt/resumes';
import type { TranslationShape } from '../shape';

export const resumesEn = {
  heading: 'Resumes',
  newResume: 'New Resume',
  cloneDraft: 'Clone Draft',
  searchPlaceholder: 'Search resume or tag…',
  snapshot: 'Snapshot',
  snapshotSaved: 'Saved!',
  history: 'History',
  historyTitle: 'History ({{count}})',
  historyClose: 'Close history',
  snapshotPlaceholder: 'Optional description (e.g. before editing summary)',
  saveSnapshotNow: 'Save Snapshot Now',
  savingSnapshot: 'Saving…',
  noSnapshots:
    'No snapshots saved yet. Save a version above or run an AI edit (an automatic backup is created before every change).',
  compareDiff: 'View diff',
  restore: 'Restore',
  sameAsCurrent: 'Matches current',
  sourceManual: 'Manual',
  sourceAi: 'Before AI',
  sourceRestore: 'Backup',
  viewEditor: 'Editor',
  viewSplit: 'Split',
  viewPreview: 'Preview',
  notFoundTitle: 'Resume not found',
  notFoundBody: 'The requested resume was not found.',
  backToResumes: 'Back to Resumes',
  exitDiff: 'Exit diff',
} as const satisfies TranslationShape<typeof resumesPt>;
