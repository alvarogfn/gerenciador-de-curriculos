import { vi } from 'vitest';
import { routeClassify, routeGenerate } from '@/services/ai/hybrid-router';
import { beforeEach, describe, expect, it } from '@/test/tools';
import type { JobPosting, ResumeDocument } from '@/types/domain';
import { evaluateResumeJobMatchDetailed } from './classifier';

vi.mock('@/services/ai/hybrid-router', () => ({
  buildMatchExecutionSignature: () => 'webgpu::local-webgpu::test-cls',
  routeClassify: vi.fn(),
  routeGenerate: vi.fn(),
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

const openJob: JobPosting = {
  company: 'Acme',
  createdAt: 1,
  description: 'React TypeScript Go',
  id: 'job-open-1',
  status: 'saved',
  title: 'Senior Frontend',
  updatedAt: 1,
};

describe('evaluateResumeJobMatchDetailed', () => {
  beforeEach(() => {
    vi.mocked(routeClassify).mockReset();
    vi.mocked(routeGenerate).mockReset();
    vi.mocked(routeClassify).mockRejectedValue(new Error('Classifier mocked off'));
    vi.mocked(routeGenerate).mockResolvedValue({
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
    });
  });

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

  it('routes evaluation through hybrid-router and stores ReviewRun in llm mode without calling classifier', async () => {
    const result = await evaluateResumeJobMatchDetailed(openJob, sampleResume, {
      forceRefresh: true,
      locale: 'pt',
      mode: 'llm',
    });

    expect(routeClassify).not.toHaveBeenCalled();
    expect(routeGenerate).toHaveBeenCalledTimes(1);
    expect(result.evaluation.scorePercent).toBe(85);
    expect(result.evaluation.modelUsed.startsWith('llm:')).toBe(true);
    expect(result.reviewRun?.strengths).toHaveLength(1);
    expect(result.reviewRun?.verdictSummary).toBe('Boa aderência técnica.');
  });

  it('runs only classifier in classifier mode without calling LLM', async () => {
    vi.mocked(routeClassify).mockResolvedValue({
      backend: 'webgpu',
      latencyMs: 3,
      modelId: 'test-cls',
      provider: 'local-webgpu',
      scores: [
        { id: 'strong', label: 'Strong', score: 0.1 },
        { id: 'partial', label: 'Partial', score: 0.1 },
        { id: 'unrelated', label: 'Unrelated', score: 0.8 },
      ],
      topLabel: { id: 'unrelated', label: 'Unrelated', score: 0.8 },
    });

    const result = await evaluateResumeJobMatchDetailed(openJob, sampleResume, {
      forceRefresh: true,
      mode: 'classifier',
    });

    expect(routeClassify).toHaveBeenCalledTimes(1);
    expect(routeGenerate).not.toHaveBeenCalled();
    expect(result.evaluation.modelUsed.startsWith('classifier:')).toBe(true);
    expect(result.evaluation.scorePercent).toBeLessThanOrEqual(15);
    expect(result.reviewRun).toBeUndefined();
  });

  it('does not let inflated classifier score overwrite a low unrelated LLM breakdown in both mode', async () => {
    vi.mocked(routeClassify).mockResolvedValue({
      backend: 'api',
      latencyMs: 4,
      modelId: 'test-cls',
      provider: 'gemini',
      scores: [
        { id: 'strong', label: 'Strong', score: 0.89 },
        { id: 'partial', label: 'Partial', score: 0.08 },
        { id: 'unrelated', label: 'Unrelated', score: 0.03 },
      ],
      topLabel: { id: 'strong', label: 'Strong', score: 0.89 },
    });
    vi.mocked(routeGenerate).mockResolvedValue({
      backend: 'api',
      latencyMs: 5,
      modelId: 'gemini-3.1-flash-lite',
      provider: 'gemini',
      text: JSON.stringify({
        breakdown: {
          domainMatch: 10,
          experienceMatch: 20,
          seniorityMatch: 30,
          skillsMatch: 15,
        },
        matchedKeywords: ['Uberlândia'],
        missingKeywords: ['Enfermagem', 'Saúde'],
        scorePercent: 18,
        strengths: [],
        suggestions: [],
        verdictSummary: 'Área não relacionada.',
      }),
    });

    const result = await evaluateResumeJobMatchDetailed(openJob, sampleResume, {
      forceRefresh: true,
      mode: 'both',
    });

    expect(routeClassify).toHaveBeenCalledTimes(1);
    expect(routeGenerate).toHaveBeenCalledTimes(1);
    expect(result.evaluation.modelUsed.startsWith('both:')).toBe(true);
    expect(result.evaluation.scorePercent).toBeLessThanOrEqual(18);
  });
});
