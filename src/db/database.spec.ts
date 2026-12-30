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
      accessibilityIssuesCount: 0,
      createdAt: now,
      fileName: 'backend.typ',
      id: 'r1',
      isDraftOnly: false,
      plainTextCache: 'Nome',
      sourceFormat: 'typst',
      tags: ['backend'],
      title: 'Backend Senior',
      typstCode: '= Nome',
      updatedAt: now,
    });

    await testDb.jobs.put({
      company: 'Acme',
      createdAt: now,
      description: 'TypeScript & Node.js',
      id: 'j1',
      status: 'saved',
      title: 'Staff Engineer',
      updatedAt: now,
    });

    await testDb.matches.put({
      breakdown: { domainMatch: 87, experienceMatch: 85, seniorityMatch: 82, skillsMatch: 90 },
      evaluatedAt: now,
      id: 'j1::r1',
      jobId: 'j1',
      matchedKeywords: ['TypeScript'],
      missingKeywords: ['Go'],
      modelUsed: 'jev-1.16',
      resumeContentHash: 'abc',
      resumeId: 'r1',
      scorePercent: 86,
      suggestions: [],
    });

    await testDb.researchReports.put({
      companySummary: 'Acme builds tools.',
      generatedAt: now,
      glassdoorInsights: { cons: [], pros: ['Remote'], summary: 'Good culture' },
      id: 'j1',
      interviewTips: {
        likelyTopics: ['Architecture'],
        preparationChecklist: [],
        sampleQuestions: [],
      },
      jobId: 'j1',
      linkedinInsights: { recentHighlights: [], summary: 'Growing' },
      sources: [],
    });

    await testDb.binaryAssets.put({
      blob: new Blob(['%PDF-1.7'], { type: 'application/pdf' }),
      id: 'a1',
      mimeType: 'application/pdf',
      updatedAt: now,
    });

    await testDb.handles.put({
      folderName: 'Curriculos',
      handle: { name: 'Curriculos' } as unknown as FileSystemDirectoryHandle,
      key: 'resumesDir',
      updatedAt: now,
    });

    await testDb.reviewRuns.put({
      breakdown: { domainMatch: 87, experienceMatch: 85, seniorityMatch: 82, skillsMatch: 90 },
      evaluatedAt: now,
      id: 'rev1',
      jobId: 'j1',
      matchedKeywords: ['TypeScript'],
      missingKeywords: ['Go'],
      modelUsed: 'jev-1.16',
      resumeContentHash: 'abc',
      resumeId: 'r1',
      scorePercent: 86,
      strengths: [
        { category: 'keyword', evidence: 'Listada no resumo', id: 'st1', title: 'TypeScript' },
      ],
      suggestions: [],
      usedMasterProfile: true,
      verdictSummary: 'Boa aderência técnica.',
    });

    await testDb.masterProfile.put({
      additionalInfo: '',
      articles: [],
      education: [],
      email: 'maria@exemplo.com',
      experiences: [],
      fullName: 'Maria Silva',
      github: '',
      headline: 'Engenheira de Software',
      id: 'default',
      languages: [],
      linkedin: '',
      location: 'Remoto',
      phone: '',
      projects: [],
      skills: [],
      summary: 'Resumo teste',
      updatedAt: now,
      website: '',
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
