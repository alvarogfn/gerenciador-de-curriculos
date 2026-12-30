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
});
