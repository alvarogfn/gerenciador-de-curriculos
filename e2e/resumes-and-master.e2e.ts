import { expect, test } from '@playwright/test';
import { finalizeStoryArtifacts, saveStoryScreenshot } from './helpers';

test('user creates a typst resume and visits master resume', async ({ browser }) => {
  const context = await browser.newContext({
    locale: 'pt-BR',
    recordVideo: { dir: 'e2e/artifacts/raw', size: { height: 540, width: 960 } },
    viewport: { height: 720, width: 1280 },
  });
  const page = await context.newPage();

  try {
    await page.goto('/master-resume');
    await expect(page).toHaveURL(/\/master-resume$/);
    await saveStoryScreenshot(page, '03-master-resume');

    await page.goto('/resumes/create');
    const titleInput = page.locator('input[type="text"], input:not([type])').first();
    await titleInput.fill('Currículo Engenheiro Full Stack');

    const textarea = page.locator('textarea').first();
    if (await textarea.isVisible()) {
      await textarea.fill('= João Silva\nExperiência em React, TypeScript e Node.js.');
    }

    await saveStoryScreenshot(page, '04-resume-create');

    const submitButton = page.getByRole('button', { name: /criar|salvar|adicionar/i }).first();
    await submitButton.click();

    await page.goto('/resumes');
    await expect(page.getByText('Currículo Engenheiro Full Stack').first()).toBeVisible();
    await saveStoryScreenshot(page, '05-resumes-list');
  } finally {
    await finalizeStoryArtifacts(context, page, 'resumes-and-master');
  }
});
