import { MemoryRouter } from 'react-router';
import { describe, expect, it, page, render } from '@/test/tools';
import { MasterResumeCard } from './master-resume-card';

describe('MasterResumeCard', () => {
  it('renders master resume summary and links to /master-resume', async () => {
    await render(
      <MemoryRouter>
        <MasterResumeCard />
      </MemoryRouter>,
      { locale: 'pt' },
    );

    await expect.element(page.getByRole('heading', { name: 'Currículo Mestre' })).toBeVisible();
    const link = page.getByRole('link', { name: 'Abrir Currículo Mestre' });
    await expect.element(link).toBeVisible();
    await expect.element(link).toHaveAttribute('href', '/master-resume');
  });
});
