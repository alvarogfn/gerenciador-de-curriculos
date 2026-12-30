import { defineConfig, presetIcons, presetWind4 } from 'unocss';

export default defineConfig({
  presets: [
    presetWind4({
      dark: 'class',
      preflights: {
        reset: true,
      },
    }),
    presetIcons({
      prefix: 'i-',
    }),
  ],
  shortcuts: {
    'badge-base':
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
    'btn-base':
      'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus',
    'btn-danger':
      'btn-base bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 px-3 py-1.5',
    'btn-ghost':
      'btn-base bg-transparent text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700 px-2.5 py-1.5',
    'btn-primary':
      'btn-base bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900 dark:bg-teal-600 dark:hover:bg-teal-500 px-3.5 py-2 shadow-sm',
    'btn-secondary':
      'btn-base bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700 px-3 py-1.5',
    'card-surface':
      'bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:border-slate-700/80',
    'input-base':
      'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500',
    'ui-focus':
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600',
  },
  theme: {
    colors: {
      'surface-page': {
        dark: '#0b1120',
        DEFAULT: '#F6F5F1',
      },
      'surface-preview': {
        dark: '#1e293b',
        DEFAULT: '#E8E6DF',
      },
    },
    font: {
      mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      sans: '"Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    },
  },
});
