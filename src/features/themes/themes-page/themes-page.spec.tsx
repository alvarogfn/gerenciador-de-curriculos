import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, page, render, userEvent } from '@/test/tools';
import { ThemesPage } from './themes-page';

describe('ThemesPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders built-in theme with mustache placeholders and allows creating a custom theme', async () => {
    await render(
      <MemoryRouter>
        <ThemesPage />
      </MemoryRouter>,
      { locale: 'pt' },
    );

    await expect
      .element(page.getByRole('heading', { level: 1, name: 'Temas de Currículo' }))
      .toBeVisible();
    await expect.element(page.getByRole('button', { name: '{{fullName}}' })).toBeVisible();

    await userEvent.click(page.getByRole('button', { name: 'Novo Tema' }));

    const nameInput = page.getByLabelText('Nome do tema');
    await expect.element(nameInput).toBeEnabled();
    await expect.element(page.getByRole('button', { name: '{{fullName}}' })).toBeEnabled();

    await userEvent.click(page.getByRole('button', { name: 'Resultado com Mestre' }));
    await expect.element(page.getByText(/Seu Nome/).first()).toBeVisible();
  });
});
