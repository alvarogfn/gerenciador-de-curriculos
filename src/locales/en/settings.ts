import type { settingsPt } from '../pt/settings';
import type { TranslationShape } from '../shape';

export const settingsEn = {
  title: 'OpenCode Settings',
  apiKeyLabel: 'OpenCode API Key',
  save: 'Save settings',
} as const satisfies TranslationShape<typeof settingsPt>;
