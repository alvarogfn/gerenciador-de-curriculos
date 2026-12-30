import { describe, expect, it, page, render } from '@/test/tools';
import { Card } from './card';

describe('Card', () => {
  it('renders children content', async () => {
    await render(<Card padding="md">Conteúdo do card</Card>);
    await expect.element(page.getByText('Conteúdo do card')).toBeVisible();
  });
});
