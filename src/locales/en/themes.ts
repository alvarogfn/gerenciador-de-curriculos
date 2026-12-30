import type { themesPt } from '../pt/themes';
import type { TranslationShape } from '../shape';

export const themesEn = {
  builtInBadge: 'Built-in',
  codeLabel: 'Theme Typst code',
  createButton: 'New Theme',
  deleteButton: 'Delete',
  descriptionLabel: 'Description (optional)',
  duplicateButton: 'Duplicate to edit',
  editorTab: 'Editor',
  emptyMasterNote:
    'Fill out your Master Resume to preview placeholders rendered with your real data.',
  nameLabel: 'Theme name',
  pageSubtitle:
    'Create Typst themes using double-mustache placeholders linked to your Master Resume:',
  placeholdersHint: 'Click any placeholder to insert it into the Typst code.',
  placeholdersTitle: 'Master Resume Placeholders',
  previewTab: 'Rendered with Master',
  readOnlyNotice:
    'This is a read-only built-in theme. Click "Duplicate to edit" to create a customizable copy.',
  savedHint: 'Saved automatically in this browser.',
  title: 'Resume Themes',
} as const satisfies TranslationShape<typeof themesPt>;
