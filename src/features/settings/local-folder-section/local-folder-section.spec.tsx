import { describe, expect, it, page, render } from '@/test/tools';
import { LocalFolderSection } from './local-folder-section';

describe('LocalFolderSection', () => {
  it('renders local folder, backup, and restore controls', async () => {
    await render(<LocalFolderSection />, { locale: 'pt' });
    await expect.element(page.getByText('Armazenamento, Pasta Local & Backup')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Backup' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Restaurar' })).toBeVisible();
  });
});
