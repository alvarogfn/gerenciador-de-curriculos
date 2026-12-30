import { playwright } from '@vitest/browser-playwright';
import react from '@vitejs/plugin-react';
import UnoCSS from 'unocss/vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [UnoCSS(), react(), tsconfigPaths()],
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
