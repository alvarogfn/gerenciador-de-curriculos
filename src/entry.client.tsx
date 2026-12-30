import i18next from 'i18next';
import { startTransition, StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { HydratedRouter } from 'react-router/dom';
import { i18nConfig } from '@/i18n/i18n';
import { DEFAULT_LOCALE, isSupportedLocale } from '@/i18n/locale';

async function hydrate(): Promise<void> {
  const domLang = document.documentElement.lang;
  const initialLng = isSupportedLocale(domLang) ? domLang : DEFAULT_LOCALE;

  await i18next.use(initReactI18next).init({
    ...i18nConfig,
    lng: initialLng,
  });

  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <I18nextProvider i18n={i18next}>
          <HydratedRouter />
        </I18nextProvider>
      </StrictMode>,
    );
  });
}

void hydrate();
