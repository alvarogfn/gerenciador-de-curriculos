import { playwright } from '@vitest/browser-playwright';
import react from '@vitejs/plugin-react';
import UnoCSS from 'unocss/vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  optimizeDeps: {
    include: [
      '@codemirror/autocomplete',
      '@codemirror/commands',
      '@codemirror/language',
      '@codemirror/lint',
      '@codemirror/merge',
      '@codemirror/state',
      '@codemirror/view',
      'codemirror-lang-typst/lezer',
      'dexie',
      'dexie-react-hooks',
      'react',
      'react-dom',
      'react-router',
    ],
  },
  plugins: [UnoCSS(), react(), tsconfigPaths()],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  test: {
    browser: {
      enabled: true,
      headless: true,
      instances: [{ browser: 'chromium' }],
      provider: playwright(),
    },
    coverage: {
      exclude: ['src/test/**', '**/*.spec.{ts,tsx}', '**/*.d.ts'],
      include: ['src/**/*.{ts,tsx}'],
      provider: 'v8',
      reporter: ['text', 'html'],
    },
    projects: [
      {
        extends: true,
        test: {
          exclude: ['src/test/visual/**'],
          include: ['src/**/*.spec.{ts,tsx}'],
          name: 'unit',
          setupFiles: ['src/test/setup.ts'],
        },
      },
      {
        extends: true,
        test: {
          include: ['src/test/visual/**/*.spec.tsx'],
          name: 'visual',
          setupFiles: ['src/test/setup.ts'],
        },
      },
    ],
  },
});
