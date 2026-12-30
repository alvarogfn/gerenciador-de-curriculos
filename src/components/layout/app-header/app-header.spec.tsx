import { MemoryRouter } from 'react-router';
import { describe, expect, it, page, render } from '@/test/tools';
import { AppHeader } from './app-header';

describe('AppHeader', () => {
  it('renders a direct link to /settings', async () => {
    await render(
      <MemoryRouter>
        <AppHeader />
      </MemoryRouter>,
      { locale: 'pt' },
    );

    const themesLink = page.getByRole('link', { name: 'Temas' });
    await expect.element(themesLink).toBeVisible();
    await expect.element(themesLink).toHaveAttribute('href', '/themes');

    const settingsLink = page.getByRole('link', { name: 'Configurações' });
    await expect.element(settingsLink).toBeVisible();
    await expect.element(settingsLink).toHaveAttribute('href', '/settings');
  });

  it('does not render Master Resume link inside header navigation', async () => {
    await render(
      <MemoryRouter>
        <AppHeader />
      </MemoryRouter>,
      { locale: 'pt' },
    );

    await expect
      .element(page.getByRole('navigation').getByRole('link', { name: 'Mestre' }))
      .not.toBeInTheDocument();
  });
});
