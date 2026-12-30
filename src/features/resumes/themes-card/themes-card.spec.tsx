import { MemoryRouter } from 'react-router';
import { describe, expect, it, page, render } from '@/test/tools';
import { ThemesCard } from './themes-card';

describe('ThemesCard', () => {
  it('renders available themes summary and links to /themes', async () => {
    await render(
      <MemoryRouter>
        <ThemesCard />
      </MemoryRouter>,
      { locale: 'pt' },
    );

    await expect.element(page.getByRole('heading', { name: 'Temas de Currículo' })).toBeVisible();
    const link = page.getByRole('link', { name: 'Abrir Temas' });
    await expect.element(link).toBeVisible();
    await expect.element(link).toHaveAttribute('href', '/themes');
  });
});
