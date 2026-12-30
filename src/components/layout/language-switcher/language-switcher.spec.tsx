import { describe, expect, it, render, userEvent } from '@/test/tools';
import { LanguageSwitcher } from './language-switcher';

describe('LanguageSwitcher', () => {
  it('switches language in runtime and persists the lng cookie', async () => {
    const screen = await render(<LanguageSwitcher />, { locale: 'pt' });

    const ptButton = screen.getByRole('button', { name: 'Português' });
    const enButton = screen.getByRole('button', { name: 'English' });

    await expect.element(ptButton).toHaveAttribute('aria-pressed', 'true');
    await expect.element(enButton).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(enButton);

    await expect.element(enButton).toHaveAttribute('aria-pressed', 'true');
    await expect.element(ptButton).toHaveAttribute('aria-pressed', 'false');
    expect(document.cookie).toContain('lng=en');
  });
});
