import { expect, test } from '@playwright/test';
import { finalizeStoryArtifacts, saveStoryScreenshot } from './helpers';

test('user creates job with markdown preview and views rendered markdown detail', async ({
  browser,
}) => {
  const context = await browser.newContext({
    locale: 'pt-BR',
    recordVideo: { dir: 'e2e/artifacts/raw', size: { height: 540, width: 960 } },
    viewport: { height: 720, width: 1280 },
  });
  const page = await context.newPage();

  try {
    await page.goto('/jobs/create');
    await page.locator('#job-title').fill('Pessoa Engenheira Frontend');
    await page.locator('#job-company').fill('Acme Tech');
    await page.locator('#job-location').fill('Remoto');
    await page
      .locator('#job-description')
      .fill(
        '## Requisitos\n\n- **React 19** e TypeScript\n- Testes com `Playwright` e Vitest\n- Acessibilidade web',
      );

    await page.getByRole('button', { name: 'Pré-visualizar' }).click();
    await expect(page.getByRole('heading', { name: 'Requisitos' })).toBeVisible();
    await saveStoryScreenshot(page, '06-job-create-markdown-preview');

    await page.getByRole('button', { name: /adicionar vaga|salvar|criar/i }).click();
    await expect(page).toHaveURL(/\/jobs\/.+/);

    await expect(page.getByRole('heading', { name: 'Requisitos' })).toBeVisible();
    await expect(page.getByText('React 19')).toBeVisible();
    await saveStoryScreenshot(page, '07-job-detail-markdown');

    const statusSelect = page.locator('#job-status-select');
    if (await statusSelect.isVisible()) {
      await statusSelect.selectOption('interview');
      await expect(statusSelect).toHaveValue('interview');
    }
  } finally {
    await finalizeStoryArtifacts(context, page, 'jobs-markdown-and-tailor');
  }
});
