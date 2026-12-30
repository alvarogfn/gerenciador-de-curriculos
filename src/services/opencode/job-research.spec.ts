import { vi } from 'vitest';
import { routeGenerate } from '@/services/ai/hybrid-router';
import { useSettingsStore } from '@/stores/settings-store';
import { beforeEach, describe, expect, it } from '@/test/tools';
import type { JobPosting } from '@/types/domain';
import { checkWebSearchProvider, researchJobPosting } from './job-research';

vi.mock('@/services/ai/hybrid-router', () => ({
  routeGenerate: vi.fn(),
}));

const sampleJob: JobPosting = {
  company: 'Acme Health',
  createdAt: 1,
  description: 'Vaga de engenharia frontend com React e TypeScript.',
  id: 'job-research-spec-1',
  status: 'saved',
  title: 'Frontend Engineer',
  updatedAt: 1,
};

describe('job-research service', () => {
  beforeEach(() => {
    vi.mocked(routeGenerate).mockReset();
    const store = useSettingsStore.getState();
    store.setEnableLocalLlm(false);
    store.setApiLlmProvider('gemini');
    store.setApiLlmModel('gemini-3.1-flash-lite');
  });

  it('reports the configured non-OpenCode provider without calling opencodeFetch', async () => {
    const status = await checkWebSearchProvider();
    expect(status).toEqual({ available: true, provider: 'gemini' });
  });

  it('routes research through routeGenerate with enableWebSearch and preserves citations', async () => {
    vi.mocked(routeGenerate).mockResolvedValue({
      backend: 'api',
      citations: [{ title: 'Glassdoor Acme', url: 'https://glassdoor.example/acme' }],
      latencyMs: 120,
      modelId: 'gemini-3.1-flash-lite',
      provider: 'gemini',
      text: JSON.stringify({
        companySummary: 'Empresa de tecnologia em saúde.',
        glassdoorInsights: {
          cons: ['Ritmo acelerado'],
          pros: ['Boa cultura'],
          summary: 'Bem avaliada.',
        },
        interviewTips: {
          likelyTopics: ['React'],
          preparationChecklist: ['Revisar TypeScript'],
          sampleQuestions: ['Como otimiza renderização?'],
        },
        linkedinInsights: {
          recentHighlights: ['Crescimento regional'],
          summary: 'Time enxuto.',
        },
      }),
    });

    const report = await researchJobPosting(sampleJob);

    expect(routeGenerate).toHaveBeenCalledTimes(1);
    expect(vi.mocked(routeGenerate).mock.calls[0]?.[0].enableWebSearch).toBe(true);
    expect(report.companySummary).toBe('Empresa de tecnologia em saúde.');
    expect(report.sources).toEqual([
      {
        snippet: '',
        title: 'Glassdoor Acme',
        url: 'https://glassdoor.example/acme',
      },
    ]);
  });
});
