import { createInstance, type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { createI18nextMiddleware } from 'remix-i18next';
import { i18nConfig } from './i18n';
import { DEFAULT_LOCALE, detectRequestLocale, SUPPORTED_LOCALES, type Locale } from './locale';

export const [i18nextMiddleware, getLocale, getI18nInstance] = createI18nextMiddleware({
  detection: {
    fallbackLanguage: DEFAULT_LOCALE,
    findLocale: async ({ request }) => detectRequestLocale(request),
    order: ['custom'],
    supportedLanguages: [...SUPPORTED_LOCALES],
  },
  i18next: i18nConfig,
});

export async function createServerI18nInstance(locale: Locale): Promise<i18n> {
  const instance = createInstance();
  await instance.use(initReactI18next).init({
    ...i18nConfig,
    lng: locale,
  });
  return instance;
}
