import { MemoryRouter } from 'react-router';
import { db } from '@/db/database';
import { DashboardPage } from '@/features/dashboard/dashboard-page/dashboard-page';
import { beforeAll, describe, expect, it, page, render } from '@/test/tools';

const DISABLE_ANIMATIONS_CSS = `
  *, *::before, *::after {
    animation-duration: 0s !important;
    animation-delay: 0s !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }
`;

const FIXED_TIMESTAMP = 1_700_000_000_000;

async function seedDeterministicData(): Promise<void> {
  await db.resumes.put({
    accessibilityIssuesCount: 0,
    createdAt: FIXED_TIMESTAMP,
    fileName: 'cv-frontend.typ',
    id: 'resume-visual-1',
    isDraftOnly: false,
    plainTextCache: 'Engenheiro Frontend React TypeScript',
    sourceFormat: 'typst',
    tags: ['frontend', 'typst'],
    title: 'Currículo Frontend',
    typstCode: '= Ana Silva\nEngenheira Frontend',
    updatedAt: FIXED_TIMESTAMP,
  });

  await db.jobs.put({
    company: 'Acme Tech',
    createdAt: FIXED_TIMESTAMP,
    description: 'React, TypeScript, UnoCSS e acessibilidade.',
    id: 'job-visual-1',
    location: 'Remoto',
    status: 'saved',
    title: 'Pessoa Engenheira Frontend Sênior',
    updatedAt: FIXED_TIMESTAMP,
  });

  await db.matches.put({
    breakdown: {
      domainMatch: 85,
      experienceMatch: 88,
      seniorityMatch: 84,
      skillsMatch: 87,
    },
    evaluatedAt: FIXED_TIMESTAMP,
    id: 'job-visual-1::resume-visual-1',
    jobId: 'job-visual-1',
    matchedKeywords: ['React', 'TypeScript'],
    missingKeywords: ['Web Vitals'],
    modelUsed: 'visual-stub',
    resumeContentHash: 'visual-hash-1',
    resumeId: 'resume-visual-1',
    scorePercent: 86,
    suggestions: [],
  });
}

describe('visual snapshots', () => {
  beforeAll(() => {
    const style = document.createElement('style');
    style.textContent = DISABLE_ANIMATIONS_CSS;
    document.head.appendChild(style);
  });

  it('dashboard desktop pt', async () => {
    await seedDeterministicData();
    await page.viewport(1280, 720);
    await render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
      { locale: 'pt' },
    );
    await expect.element(page.getByText('Currículo Frontend')).toBeVisible();
    await expect(page.getByRole('main')).toMatchScreenshot('dashboard-desktop-pt');
  });

  it('dashboard desktop en', async () => {
    await seedDeterministicData();
    await page.viewport(1280, 720);
    await render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
      { locale: 'en' },
    );
    await expect.element(page.getByText('Currículo Frontend')).toBeVisible();
    await expect(page.getByRole('main')).toMatchScreenshot('dashboard-desktop-en');
  });

  it('dashboard mobile pt', async () => {
    await seedDeterministicData();
    await page.viewport(390, 844);
    await render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
      { locale: 'pt' },
    );
    await expect.element(page.getByRole('button', { name: 'Analisar Currículos' })).toBeVisible();
    await expect(page.getByRole('main')).toMatchScreenshot('dashboard-mobile-pt');
  });
});
