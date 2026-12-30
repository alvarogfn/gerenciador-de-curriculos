import { describe, expect, it } from '@/test/tools';
import { CurriculoDatabase } from '@/db/database';
import {
  buildJobSlug,
  buildTailoredFileBaseName,
  computeContentHash,
} from '@/services/storage/resume-repository';

describe('CurriculoDatabase (Dexie v4)', () => {
  it('stores and retrieves records across all 6 tables', async () => {
    const testDb = new CurriculoDatabase(`test-db-${Date.now()}`);
    const now = Date.now();

    await testDb.resumes.put({
      id: 'r1',
      title: 'Backend Senior',
      fileName: 'backend.typ',
      sourceFormat: 'typst',
      typstCode: '= Nome',
      plainTextCache: 'Nome',
      isDraftOnly: false,
      tags: ['backend'],
      accessibilityIssuesCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    await testDb.jobs.put({
      id: 'j1',
      title: 'Staff Engineer',
      company: 'Acme',
      description: 'TypeScript & Node.js',
      status: 'saved',
      createdAt: now,
      updatedAt: now,
    });

    await testDb.matches.put({
      id: 'j1::r1',
      jobId: 'j1',
      resumeId: 'r1',
      resumeContentHash: 'abc',
      scorePercent: 86,
      breakdown: { skillsMatch: 90, experienceMatch: 85, seniorityMatch: 82, domainMatch: 87 },
      matchedKeywords: ['TypeScript'],
      missingKeywords: ['Go'],
      suggestions: [],
      modelUsed: 'jev-1.16',
      evaluatedAt: now,
    });

    await testDb.researchReports.put({
      id: 'j1',
      jobId: 'j1',
      companySummary: 'Acme builds tools.',
      glassdoorInsights: { summary: 'Good culture', pros: ['Remote'], cons: [] },
      linkedinInsights: { summary: 'Growing', recentHighlights: [] },
      interviewTips: {
        likelyTopics: ['Architecture'],
        sampleQuestions: [],
        preparationChecklist: [],
      },
      sources: [],
      generatedAt: now,
    });

    await testDb.binaryAssets.put({
      id: 'a1',
      mimeType: 'application/pdf',
      blob: new Blob(['%PDF-1.7'], { type: 'application/pdf' }),
      updatedAt: now,
    });

    await testDb.handles.put({
      key: 'resumesDir',
      handle: { name: 'Curriculos' } as unknown as FileSystemDirectoryHandle,
      folderName: 'Curriculos',
      updatedAt: now,
    });

    await testDb.reviewRuns.put({
      id: 'rev1',
      jobId: 'j1',
      resumeId: 'r1',
      resumeContentHash: 'abc',
      scorePercent: 86,
      breakdown: { skillsMatch: 90, experienceMatch: 85, seniorityMatch: 82, domainMatch: 87 },
      strengths: [
        { id: 'st1', category: 'keyword', title: 'TypeScript', evidence: 'Listada no resumo' },
      ],
      matchedKeywords: ['TypeScript'],
      missingKeywords: ['Go'],
      suggestions: [],
      verdictSummary: 'Boa aderência técnica.',
      usedMasterProfile: true,
      modelUsed: 'jev-1.16',
      evaluatedAt: now,
    });

    await testDb.masterProfile.put({
      id: 'default',
      fullName: 'Maria Silva',
      headline: 'Engenheira de Software',
      email: 'maria@exemplo.com',
      phone: '',
      location: 'Remoto',
      linkedin: '',
      github: '',
      website: '',
      summary: 'Resumo teste',
      experiences: [],
      education: [],
      projects: [],
      articles: [],
      skills: [],
      languages: [],
      additionalInfo: '',
      updatedAt: now,
    });

    expect((await testDb.resumes.get('r1'))?.title).toBe('Backend Senior');
    expect((await testDb.jobs.get('j1'))?.company).toBe('Acme');
    expect((await testDb.matches.get('j1::r1'))?.scorePercent).toBe(86);
    expect((await testDb.researchReports.get('j1'))?.companySummary).toBe('Acme builds tools.');
    expect((await testDb.binaryAssets.get('a1'))?.mimeType).toBe('application/pdf');
    expect((await testDb.handles.get('resumesDir'))?.folderName).toBe('Curriculos');
    expect((await testDb.reviewRuns.get('rev1'))?.usedMasterProfile).toBe(true);
    expect((await testDb.masterProfile.get('default'))?.fullName).toBe('Maria Silva');

    await testDb.delete();
  });
});

describe('slug and hashing helpers', () => {
  it('normalizes accented job titles into deterministic filenames', () => {
    expect(buildJobSlug('Engenheiro(a) de Software Sênior — São Paulo!')).toBe(
      'engenheiro-a-de-software-senior-sao-paulo',
    );
    expect(buildTailoredFileBaseName('Dev Full-Stack Pleno')).toBe(
      'curriculo-dev-full-stack-pleno',
    );
  });

  it('produces consistent SHA-256 hashes', async () => {
    const h1 = await computeContentHash('React TypeScript');
    const h2 = await computeContentHash('  React TypeScript  ');
    const h3 = await computeContentHash('Python Django');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toHaveLength(64);
  });
});
