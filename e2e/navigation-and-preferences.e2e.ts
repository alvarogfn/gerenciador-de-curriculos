import { expect, test } from '@playwright/test';
import { finalizeStoryArtifacts, saveStoryScreenshot } from './helpers';

test('user navigates across routes, toggles language and dark theme', async ({ browser }) => {
  const context = await browser.newContext({
    locale: 'pt-BR',
    recordVideo: { dir: 'e2e/artifacts/raw', size: { height: 540, width: 960 } },
    viewport: { height: 720, width: 1280 },
  });
  const page = await context.newPage();

  try {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Gerar com IA' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Novo' })).toBeVisible();
    await saveStoryScreenshot(page, '01-dashboard-pt-light');

    const themeToggle = page.getByRole('switch', { name: /escuro|dark|claro|light/i }).first();
    await expect(themeToggle).toBeVisible();
    await themeToggle.click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await saveStoryScreenshot(page, '02-dashboard-pt-dark');
    await themeToggle.click();

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { exact: true, name: 'Mestre' })).toHaveCount(0);
    await expect(
      page.getByRole('banner').getByRole('link', { exact: true, name: 'Temas' }),
    ).toHaveCount(0);

    await nav.getByRole('link', { exact: true, name: 'Vagas' }).click();
    await expect(page).toHaveURL(/\/jobs$/);

    await nav.getByRole('link', { exact: true, name: 'Aderência' }).click();
    await expect(page).toHaveURL(/\/matches$/);

    await nav.getByRole('link', { exact: true, name: 'Currículos' }).click();
    await expect(page).toHaveURL(/\/resumes$/);

    await page.getByRole('link', { name: 'Abrir Temas' }).click();
    await expect(page).toHaveURL(/\/themes$/);

    await nav.getByRole('link', { exact: true, name: 'Currículos' }).click();
    await expect(page).toHaveURL(/\/resumes$/);

    await page.getByRole('link', { name: 'Abrir Currículo Mestre' }).click();
    await expect(page).toHaveURL(/\/master-resume$/);

    await page.getByRole('link', { exact: true, name: 'Configurações' }).click();
    await expect(page).toHaveURL(/\/settings$/);
  } finally {
    await finalizeStoryArtifacts(context, page, 'navigation-and-preferences');
  }
});
