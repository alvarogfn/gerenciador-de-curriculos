import { expect, test } from '@playwright/test';
import { finalizeStoryArtifacts, saveStoryScreenshot } from './helpers';

test('user inspects matches graph and configures ai settings', async ({ browser }) => {
  const context = await browser.newContext({
    locale: 'pt-BR',
    recordVideo: { dir: 'e2e/artifacts/raw', size: { height: 540, width: 960 } },
    viewport: { height: 720, width: 1280 },
  });
  const page = await context.newPage();

  try {
    await page.goto('/matches');
    await expect(page).toHaveURL(/\/matches$/);
    await saveStoryScreenshot(page, '08-matches-graph');

    await page.goto('/settings');
    await expect(page.getByRole('heading', { level: 1, name: 'Configurações' })).toBeVisible();

    const sessionOnlyCheckbox = page.getByRole('checkbox', {
      name: /Manter chave apenas para sessão/i,
    });
    await expect(sessionOnlyCheckbox).toBeVisible();
    await sessionOnlyCheckbox.click();
    await expect(sessionOnlyCheckbox).not.toBeChecked();
    await sessionOnlyCheckbox.click();
    await expect(sessionOnlyCheckbox).toBeChecked();

    await expect(page.getByText(/Pasta Local|Backup/i).first()).toBeVisible();
    await saveStoryScreenshot(page, '09-settings-desktop-light');

    const themeToggle = page.getByRole('switch', { name: /escuro|dark|claro|light/i }).first();
    await expect(themeToggle).toBeVisible();
    await themeToggle.click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await saveStoryScreenshot(page, '10-settings-desktop-dark');
  } finally {
    await finalizeStoryArtifacts(context, page, 'matches-and-settings');
  }
});
