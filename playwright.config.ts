import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  fullyParallel: false,
  outputDir: 'e2e/artifacts/raw',
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        screenshot: 'on',
        video: {
          mode: 'on',
          size: { height: 540, width: 960 },
        },
        viewport: { height: 720, width: 1280 },
      },
    },
  ],
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  retries: 0,
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    locale: 'pt-BR',
    trace: 'off',
  },
  webServer: {
    command: 'pnpm dev --host 127.0.0.1 --port 4173',
    reuseExistingServer: true,
    timeout: 60_000,
    url: 'http://127.0.0.1:4173/health',
  },
  workers: 1,
});
