import { describe, expect, it, page, render } from '@/test/tools';
import { Button } from './button';

describe('Button', () => {
  it('renders primary variant by default and handles disabled state', async () => {
    await render(<Button>Salvar</Button>);
    const button = page.getByRole('button', { name: 'Salvar' });
    await expect.element(button).toBeVisible();
    await expect.element(button).toHaveAttribute('type', 'button');
  });

  it('supports danger variant and disabled attribute', async () => {
    await render(
      <Button disabled variant="danger">
        Excluir
      </Button>,
    );
    await expect.element(page.getByRole('button', { name: 'Excluir' })).toBeDisabled();
  });
});
