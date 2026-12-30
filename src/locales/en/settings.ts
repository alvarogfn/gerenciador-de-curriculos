import type { settingsPt } from '../pt/settings';
import type { TranslationShape } from '../shape';

export const settingsEn = {
  apiKeyLabel: 'OpenCode API Key',
  save: 'Save settings',
  title: 'OpenCode Settings',
} as const satisfies TranslationShape<typeof settingsPt>;
