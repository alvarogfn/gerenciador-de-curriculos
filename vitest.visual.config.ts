import { playwright } from '@vitest/browser-playwright';
import react from '@vitejs/plugin-react';
import UnoCSS from 'unocss/vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router'],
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
    include: ['src/test/visual/**/*.spec.tsx'],
    setupFiles: ['src/test/setup.ts'],
  },
});
