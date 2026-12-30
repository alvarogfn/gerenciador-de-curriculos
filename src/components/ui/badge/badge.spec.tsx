import { describe, expect, it, page, render } from '@/test/tools';
import { Badge } from './badge';

describe('Badge', () => {
  it('renders text content with variants', async () => {
    await render(<Badge variant="success">OK</Badge>);
    await expect.element(page.getByText('OK')).toBeVisible();
  });
});
