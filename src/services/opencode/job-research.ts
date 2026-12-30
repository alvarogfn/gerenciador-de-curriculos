import { z } from 'zod';
import { db } from '@/db/database';
import {
  createLinkedAbortController,
  registerCloudLlmController,
} from '@/services/ai/cloud-abort-registry';
import { routeGenerate } from '@/services/ai/hybrid-router';
import { useSettingsStore } from '@/stores/settings-store';
import type { JobPosting, JobResearchReport } from '@/types/domain';
import { extractJsonFromText, opencodeFetch } from './transport';

const WebSearchItemSchema = z.object({
  content: z.string().optional().default(''),
  snippet: z.string().optional().default(''),
  title: z.string().default('Fonte'),
  url: z.string().url().or(z.string().min(1)),
});

const WebSearchResponseSchema = z.object({
  data: z.array(WebSearchItemSchema).optional().default([]),
  results: z.array(WebSearchItemSchema).optional().default([]),
});

const ResearchReportContentSchema = z.object({
  companySummary: z.string().default('Resumo indisponível.'),
  glassdoorInsights: z.object({
    cons: z.array(z.string()).default([]),
    pros: z.array(z.string()).default([]),
    salarySignals: z.string().optional(),
    summary: z.string().default(''),
  }),
  interviewTips: z.object({
    likelyTopics: z.array(z.string()).default([]),
    preparationChecklist: z.array(z.string()).default([]),
    sampleQuestions: z.array(z.string()).default([]),
  }),
  linkedinInsights: z.object({
    companySizeOrStage: z.string().optional(),
    recentHighlights: z.array(z.string()).default([]),
    summary: z.string().default(''),
  }),
});

export interface WebSearchProviderStatus {
  available: boolean;
  estimatedCostPerRunUsd: number;
  provider?: string;
}

export async function checkWebSearchProvider(): Promise<WebSearchProviderStatus> {
  try {
    const res = await opencodeFetch('/console/api/websearch/provider', { method: 'GET' });
    const data = (await res.json()) as { enabled?: boolean; provider?: string };
    return {
      available: data.enabled !== false,
      estimatedCostPerRunUsd: 0.04, // up to 4 queries × $0.01
      provider: data.provider ?? 'opencode',
    };
  } catch {
    return { available: false, estimatedCostPerRunUsd: 0.04 };
  }
}

async function runSingleWebSearch(
  query: string,
  signal?: AbortSignal,
): Promise<Array<{ snippet: string; title: string; url: string }>> {
  const res = await opencodeFetch('/console/api/websearch', {
    body: JSON.stringify({ limit: 8, query }),
    method: 'POST',
    signal,
  });
  const json = await res.json();
  const parsed = WebSearchResponseSchema.parse(json);
  const items = parsed.results.length > 0 ? parsed.results : parsed.data;
  return items.slice(0, 8).map((item) => ({
    snippet: item.snippet || item.content || '',
    title: item.title,
    url: item.url,
  }));
}

/**
 * RF-9: Orchestrates up to 4 targeted OpenCode Web Search queries
 * (Glassdoor, LinkedIn, company culture, interview tips) and synthesizes
 * a structured JobResearchReport validated with Zod.
 */
export async function researchJobPosting(
  job: JobPosting,
  signal?: AbortSignal,
): Promise<JobResearchReport> {
  const settings = useSettingsStore.getState();
  if (settings.ai.local.enableLocalLlm) {
    throw new Error(
      'Pesquisa web (job-research) indisponível com "Habilitar LLM local" ativado. Desative o LLM local em /settings para usar busca web.',
    );
  }

  const { cleanup, controller } = createLinkedAbortController(signal);
  const unregister = registerCloudLlmController(controller);

  try {
    const queries = [
      `${job.company} Glassdoor avaliações prós contras salários`,
      `${job.company} LinkedIn tamanho cultura destaques recentes`,
      `${job.company} ${job.title} entrevista perguntas processo seletivo`,
      `${job.company} missão produtos engenharia tecnologia`,
    ];

    const allSources: Array<{ snippet: string; title: string; url: string }> = [];
    const seenUrls = new Set<string>();

    const results = await Promise.all(
      queries.map((query) => runSingleWebSearch(query, controller.signal)),
    );
    for (const hits of results) {
      for (const hit of hits) {
        if (!seenUrls.has(hit.url)) {
          seenUrls.add(hit.url);
          allSources.push(hit);
        }
      }
    }
    const system = [
      'Você é um analista de carreira preparando um dossiê objetivo para candidatura e entrevista.',
      'Baseie-se EXCLUSIVAMENTE nos trechos de busca fornecidos.',
      'Responda APENAS JSON válido no formato:',
      '{',
      '  "companySummary": string,',
      '  "glassdoorInsights": { "summary": string, "pros": string[], "cons": string[], "salarySignals"?: string },',
      '  "linkedinInsights": { "summary": string, "companySizeOrStage"?: string, "recentHighlights": string[] },',
      '  "interviewTips": { "likelyTopics": string[], "sampleQuestions": string[], "preparationChecklist": string[] }',
      '}',
    ].join('\n');

    const user = [
      `## Vaga: ${job.title} — ${job.company}`,
      job.description.slice(0, 1500),
      '',
      '## Resultados de Pesquisa Web:',
      allSources
        .slice(0, 24)
        .map((s, i) => `[${i + 1}] ${s.title}\nURL: ${s.url}\n${s.snippet}`)
        .join('\n\n'),
    ].join('\n');

    const response = await routeGenerate({
      messages: [
        { content: system, role: 'system' },
        { content: user, role: 'user' },
      ],
      signal: controller.signal,
    });

    const parsed = ResearchReportContentSchema.parse(extractJsonFromText(response.text));

    const report: JobResearchReport = {
      id: job.id,
      jobId: job.id,
      ...parsed,
      generatedAt: Date.now(),
      sources: allSources.slice(0, 20),
    };

    await db.researchReports.put(report);
    await db.jobs.update(job.id, { researchReportId: report.id, updatedAt: Date.now() });

    return report;
  } finally {
    unregister();
    cleanup();
  }
}
