import { buttonStyles } from '@/components/ui/button/styles';
import { cx } from 'cva';
import {
  Briefcase,
  FileCode2,
  FileText,
  LayoutDashboard,
  Network,
  Palette,
  Settings,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';
import { useSettingsStore } from '@/stores/settings-store';
import { LanguageSwitcher } from '../language-switcher/language-switcher';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

export function AppHeader() {
  const { t } = useTranslation('common');
  const apiKey = useSettingsStore((s) => s.apiKey);

  return (
    <header className="shrink-0 border-b border-slate-200 bg-white/95 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/90">
      <div className="page-container px-4 space-y-2">
        {/* Row 1: Brand (left) + Navigation (right) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            className="flex items-center gap-2.5 text-slate-900 no-underline dark:text-slate-100"
            to="/"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white shadow-sm">
              <FileCode2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight tracking-tight">
                {t('brand.title')}
              </div>
              <div className="text-[11px] leading-tight text-slate-500 dark:text-slate-400">
                {t('brand.subtitle')}
              </div>
            </div>
          </Link>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-2.5">
            <LanguageSwitcher />
            <ThemeToggle />
            <div aria-hidden="true" className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
            <nav
              aria-label={t('nav.label')}
              className="flex flex-wrap items-center justify-end gap-1"
            >
              {[
                { end: true, icon: LayoutDashboard, label: t('nav.home'), to: '/' },
                { end: false, icon: FileText, label: t('nav.resumes'), to: '/resumes' },
                { end: false, icon: Briefcase, label: t('nav.jobs'), to: '/jobs' },
                { end: false, icon: Network, label: t('nav.matches'), to: '/matches' },
              ].map(({ end, icon: Icon, label, to }) => (
                <NavLink
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors no-underline ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 border border-teal-200/80 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                    }`
                  }
                  end={end}
                  key={to}
                  to={to}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        {/* Row 2: Themes + Settings links right-aligned under nav */}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-2 dark:border-slate-800/80">
          <Link
            className={cx(buttonStyles({ variant: 'secondary' }), 'py-1.5 text-xs no-underline')}
            to="/themes"
          >
            <Palette className="h-3.5 w-3.5" />
            {t('nav.themes')}
          </Link>
          <Link
            className={cx(
              buttonStyles({ variant: 'secondary' }),
              'py-1.5 text-xs no-underline',
              apiKey
                ? 'border-teal-300 bg-teal-50/60 text-teal-900 dark:border-teal-700 dark:bg-teal-950/50 dark:text-teal-200'
                : '',
            )}
            to="/settings"
          >
            <Settings className="h-3.5 w-3.5" />
            {t('nav.settings')}
          </Link>
        </div>
      </div>
    </header>
  );
}
