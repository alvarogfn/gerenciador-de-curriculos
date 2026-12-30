import { defineConfig, presetIcons, presetWind4 } from 'unocss';

export default defineConfig({
  content: {
    pipeline: {
      include: [/\.(vue|svelte|[jt]sx|mdx?|astro|elm|php|phtml|html)($|\?)/, 'src/**/styles.ts'],
    },
  },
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
