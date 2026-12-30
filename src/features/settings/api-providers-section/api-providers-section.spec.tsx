import { describe, expect, it, page, render, userEvent } from '@/test/tools';
import { ApiProvidersSection } from './api-providers-section';

describe('ApiProvidersSection', () => {
  it('renders all four canonical API providers and single session-only checkbox', async () => {
    await render(<ApiProvidersSection />, { locale: 'pt' });
    await expect.element(page.getByText('OpenCode', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Google Gemini')).toBeVisible();
    await expect.element(page.getByText('Anthropic Claude')).toBeVisible();
    await expect.element(page.getByText('OpenAI ChatGPT')).toBeVisible();

    const sessionCheckbox = page.getByRole('checkbox', {
      name: 'Manter chave apenas para sessão',
    });
    await expect.element(sessionCheckbox).toBeChecked();
    await userEvent.click(sessionCheckbox);
    await expect.element(sessionCheckbox).not.toBeChecked();
    await expect.element(page.getByText(/localStorage.*XSS/i)).toBeVisible();
  });
});
