import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { BUILT_IN_THEMES, useThemeStore } from '@/stores/theme-store';
import { cx } from 'cva';
import { ArrowRight, Palette } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function ThemesCard() {
  const { t } = useTranslation('resumes');
  const customThemes = useThemeStore((s) => s.customThemes);
  const customCount = customThemes.length;
  const totalCount = BUILT_IN_THEMES.length + customCount;

  return (
    <section
      aria-label={t('themesCard.title')}
      className={cx(
        cardStyles(),
        'flex flex-wrap items-center justify-between gap-4 border-slate-200/90 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/50',
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <Palette className="h-5 w-5" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t('themesCard.title')}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t('themesCard.description')}
          </p>
          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {t('themesCard.summary', { custom: customCount, total: totalCount })}
          </p>
        </div>
      </div>

      <Link
        className={cx(
          buttonStyles({ variant: 'secondary' }),
          'shrink-0 px-3.5 py-2 text-xs no-underline',
        )}
        to="/themes"
      >
        {t('themesCard.cta')}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}
