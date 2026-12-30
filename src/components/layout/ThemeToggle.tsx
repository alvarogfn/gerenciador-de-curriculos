import { Moon, Sun } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

const THEME_STORAGE_KEY = 'curriculo-typst:theme';

function getInitialDark(): boolean {
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark');
  }
  return false;
}

export function ThemeToggle(): ReactNode {
  const { t } = useTranslation('common');
  const [isDark, setIsDark] = useState<boolean>(getInitialDark);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const syncFromSystem = () => {
      try {
        if (!localStorage.getItem(THEME_STORAGE_KEY)) {
          document.documentElement.classList.toggle('dark', media.matches);
          setIsDark(media.matches);
        }
      } catch {
        document.documentElement.classList.toggle('dark', media.matches);
        setIsDark(media.matches);
      }
    };

    media.addEventListener('change', syncFromSystem);
    return () => media.removeEventListener('change', syncFromSystem);
  }, []);

  const toggle = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return (
    <button
      aria-checked={isDark}
      aria-label={isDark ? t('theme.toLight') : t('theme.toDark')}
      className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-slate-300 bg-slate-200/80 p-0.5 transition-colors duration-200 hover:border-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-600 dark:bg-slate-700"
      onClick={toggle}
      role="switch"
      title={isDark ? t('theme.toLight') : t('theme.toDark')}
      type="button"
    >
      <span
        className={`flex h-5.5 w-5.5 items-center justify-center rounded-full bg-white text-amber-500 shadow-sm transition-transform duration-200 dark:bg-slate-900 dark:text-teal-300 ${
          isDark ? 'translate-x-5' : 'translate-x-0'
        }`}
      >
        {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
}
