import { describe, expect, it, page, render } from '@/test/tools';
import { ApiProvidersSection } from './api-providers-section';

describe('ApiProvidersSection', () => {
  it('renders all four canonical API providers with Claude and ChatGPT as display labels', async () => {
    await render(<ApiProvidersSection />, { locale: 'pt' });
    await expect.element(page.getByText('OpenCode', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Google Gemini')).toBeVisible();
    await expect.element(page.getByText('Anthropic Claude')).toBeVisible();
    await expect.element(page.getByText('OpenAI ChatGPT')).toBeVisible();
  });
});
