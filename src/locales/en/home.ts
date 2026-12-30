import type { homePt } from '../pt/home';
import type { TranslationShape } from '../shape';

export const homeEn = {
  resizeLabel: 'Resize columns',
} as const satisfies TranslationShape<typeof homePt>;
