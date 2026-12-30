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

    const settingsLink = page.getByRole('link', { name: 'Configurações' });
    await expect.element(settingsLink).toBeVisible();
    await expect.element(settingsLink).toHaveAttribute('href', '/settings');
  });

  it('does not render Master Resume or Themes links inside header', async () => {
    await render(
      <MemoryRouter>
        <AppHeader />
      </MemoryRouter>,
      { locale: 'pt' },
    );

    await expect
      .element(page.getByRole('navigation').getByRole('link', { name: 'Mestre' }))
      .not.toBeInTheDocument();
    await expect.element(page.getByRole('link', { name: 'Temas' })).not.toBeInTheDocument();
  });
});
