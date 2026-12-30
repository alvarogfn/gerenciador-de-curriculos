import { describe, expect, it, page, render } from '@/test/tools';
import { LocalFolderSection } from './local-folder-section';

describe('LocalFolderSection', () => {
  it('renders local folder settings heading and description', async () => {
    await render(<LocalFolderSection />, { locale: 'pt' });
    await expect.element(page.getByText('Armazenamento e Pasta Local')).toBeVisible();
  });
});
