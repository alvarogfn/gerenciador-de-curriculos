import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { useMasterProfile } from '@/services/storage/hooks';
import { cx } from 'cva';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function MasterResumeCard() {
  const { t } = useTranslation('resumes');
  const master = useMasterProfile();

  const experienceCount = master?.experiences.length ?? 0;
  const skillCount = master?.skills.length ?? 0;
  const hasContent = Boolean(
    master && (master.fullName.trim() || experienceCount > 0 || skillCount > 0),
  );

  return (
    <section
      aria-label={t('masterCard.title')}
      className={cx(
        cardStyles(),
        'flex flex-wrap items-center justify-between gap-4 border-teal-200/80 bg-teal-50/40 p-4 dark:border-teal-900/70 dark:bg-teal-950/25',
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-100/70 text-teal-800 dark:border-teal-800 dark:bg-teal-900/50 dark:text-teal-300">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t('masterCard.title')}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t('masterCard.description')}
          </p>
          <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
            {hasContent
              ? t('masterCard.summary', { experiences: experienceCount, skills: skillCount })
              : t('masterCard.emptyHint')}
          </p>
        </div>
      </div>

      <Link
        className={cx(
          buttonStyles({ variant: 'primary' }),
          'shrink-0 px-3.5 py-2 text-xs no-underline',
        )}
        to="/master-resume"
      >
        {t('masterCard.cta')}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}
