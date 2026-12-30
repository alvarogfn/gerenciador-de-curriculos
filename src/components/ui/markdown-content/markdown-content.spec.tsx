import { describe, expect, it, page, render } from '@/test/tools';
import { MarkdownContent } from './markdown-content';

const SAMPLE_MD = [
  '# Estágio de Automação',
  '',
  '**Empresa:** Unique Medcenter',
  '**Localização:** Uberlândia, MG',
  '',
  '## Descrição',
  '',
  'Atuar com *dados* e `Python`.',
  '',
  '- Requisito A',
  '- [Site oficial](https://example.com)',
  '- [Perigoso](javascript:alert(1))',
].join('\n');

describe('MarkdownContent', () => {
  it('renders headings, bold metadata, inline code, lists, and safe links only', async () => {
    await render(<MarkdownContent content={SAMPLE_MD} />);

    await expect
      .element(page.getByRole('heading', { level: 1, name: 'Estágio de Automação' }))
      .toBeVisible();
    await expect.element(page.getByRole('heading', { level: 2, name: 'Descrição' })).toBeVisible();
    await expect.element(page.getByText('Empresa:', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Python', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Requisito A')).toBeVisible();

    const safeLink = page.getByRole('link', { name: 'Site oficial' });
    await expect.element(safeLink).toHaveAttribute('href', 'https://example.com');
    await expect.element(page.getByRole('link', { name: 'Perigoso' })).not.toBeInTheDocument();
  });
});
