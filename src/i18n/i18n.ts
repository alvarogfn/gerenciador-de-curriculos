import type { InitOptions } from 'i18next';
import { resources } from '@/locales';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './locale';

export const NAMESPACES = [
  'common',
  'home',
  'master-resume',
  'resumes',
  'jobs',
  'tailor',
  'matches',
  'settings',
  'themes',
] as const;

export const defaultNS = 'common';

export const i18nConfig: InitOptions = {
  defaultNS,
  fallbackLng: DEFAULT_LOCALE,
  interpolation: {
    escapeValue: false,
  },
  ns: [...NAMESPACES],
  resources,
  supportedLngs: [...SUPPORTED_LOCALES],
};
