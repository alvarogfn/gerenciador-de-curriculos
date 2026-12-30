import { vi } from 'vitest';
import { describe, expect, it } from '@/test/tools';
import type { JobPosting, ResumeDocument } from '@/types/domain';
import { evaluateResumeJobMatchDetailed } from './classifier';

vi.mock('@/services/ai/hybrid-router', () => ({
  buildMatchExecutionSignature: () => 'webgpu::local-webgpu::test-cls',
  routeClassify: vi.fn().mockRejectedValue(new Error('Classifier mocked off')),
  routeGenerate: vi.fn().mockResolvedValue({
    backend: 'webgpu',
    latencyMs: 5,
    modelId: 'test-llm',
    provider: 'local-webgpu',
    text: JSON.stringify({
      breakdown: {
        domainMatch: 80,
        experienceMatch: 85,
        seniorityMatch: 75,
        skillsMatch: 90,
      },
      matchedKeywords: ['React', 'TypeScript'],
      missingKeywords: ['Go'],
      scorePercent: 84,
      strengths: [
        {
          category: 'keyword',
          evidence: 'React e TypeScript no resumo.',
          title: 'Stack principal compatível',
        },
      ],
      suggestions: [],
      verdictSummary: 'Boa aderência técnica.',
    }),
  }),
}));

const sampleResume: ResumeDocument = {
  accessibilityIssuesCount: 0,
  createdAt: 1,
  fileName: 'cv.typ',
  id: 'res-spec-1',
  isDraftOnly: false,
  plainTextCache: 'React TypeScript',
  sourceFormat: 'typst',
  tags: [],
  title: 'CV Teste',
  typstCode: '= CV',
  updatedAt: 1,
};

describe('evaluateResumeJobMatchDetailed', () => {
  it('blocks evaluation without calling transport when job is frozen', async () => {
    const frozenJob: JobPosting = {
      appliedAt: 10,
      appliedResumeId: 'res-spec-1',
      company: 'Acme',
      createdAt: 1,
      description: 'React TypeScript',
      id: 'job-frozen-1',
      status: 'applied',
      title: 'Senior Frontend',
      updatedAt: 10,
    };

    await expect(evaluateResumeJobMatchDetailed(frozenJob, sampleResume)).rejects.toThrow(
      /congelada/i,
    );
  });

  it('routes evaluation through hybrid-router and stores ReviewRun', async () => {
    const openJob: JobPosting = {
      company: 'Acme',
      createdAt: 1,
      description: 'React TypeScript Go',
      id: 'job-open-1',
      status: 'saved',
      title: 'Senior Frontend',
      updatedAt: 1,
    };

    const result = await evaluateResumeJobMatchDetailed(openJob, sampleResume, {
      forceRefresh: true,
      locale: 'pt',
    });

    expect(result.evaluation.scorePercent).toBe(84);
    expect(result.reviewRun?.strengths).toHaveLength(1);
    expect(result.reviewRun?.verdictSummary).toBe('Boa aderência técnica.');
  });
});
