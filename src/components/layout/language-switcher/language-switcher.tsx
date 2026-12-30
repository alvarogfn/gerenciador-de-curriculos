import { Globe } from 'lucide-react';
import { useCallback, type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isSupportedLocale,
  persistClientLocale,
  SUPPORTED_LOCALES,
  type Locale,
} from '@/i18n/locale';
import { languageButtonStyles } from './styles';

function LanguageSwitcher(): ReactNode {
  const { i18n, t } = useTranslation('common');
  const currentLocale: Locale = isSupportedLocale(i18n.language) ? i18n.language : 'pt';

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>): void => {
      const nextLocale = event.currentTarget.dataset.locale;
      if (!isSupportedLocale(nextLocale) || nextLocale === currentLocale) return;
      persistClientLocale(nextLocale);
      void i18n.changeLanguage(nextLocale);
    },
    [currentLocale, i18n],
  );

  return (
    <fieldset
      aria-label={t('language.label')}
      className="m-0 inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800"
    >
      <Globe
        aria-hidden="true"
        className="mx-1 h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400"
      />
      {SUPPORTED_LOCALES.map((loc) => {
        const active = loc === currentLocale;
        return (
          <button
            aria-label={loc === 'pt' ? t('language.pt') : t('language.en')}
            aria-pressed={active}
            className={languageButtonStyles({ active })}
            data-locale={loc}
            key={loc}
            onClick={handleClick}
            type="button"
          >
            {loc === 'pt' ? t('language.ptShort') : t('language.enShort')}
          </button>
        );
      })}
    </fieldset>
  );
}

export { LanguageSwitcher };
