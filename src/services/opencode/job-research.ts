import { z } from 'zod';
import { db } from '@/db/database';
import { useSettingsStore } from '@/stores/settings-store';
import type { JobPosting, JobResearchReport } from '@/types/domain';
import { extractJsonFromText, opencodeChatCompletion, opencodeFetch } from './transport';

const WebSearchItemSchema = z.object({
  title: z.string().default('Fonte'),
  url: z.string().url().or(z.string().min(1)),
  snippet: z.string().optional().default(''),
  content: z.string().optional().default(''),
});

const WebSearchResponseSchema = z.object({
  results: z.array(WebSearchItemSchema).optional().default([]),
  data: z.array(WebSearchItemSchema).optional().default([]),
});

const ResearchReportContentSchema = z.object({
  companySummary: z.string().default('Resumo indisponível.'),
  glassdoorInsights: z.object({
    summary: z.string().default(''),
    pros: z.array(z.string()).default([]),
    cons: z.array(z.string()).default([]),
    salarySignals: z.string().optional(),
  }),
  linkedinInsights: z.object({
    summary: z.string().default(''),
    companySizeOrStage: z.string().optional(),
    recentHighlights: z.array(z.string()).default([]),
  }),
  interviewTips: z.object({
    likelyTopics: z.array(z.string()).default([]),
    sampleQuestions: z.array(z.string()).default([]),
    preparationChecklist: z.array(z.string()).default([]),
  }),
});

export interface WebSearchProviderStatus {
  available: boolean;
  provider?: string;
  estimatedCostPerRunUsd: number;
}

export async function checkWebSearchProvider(): Promise<WebSearchProviderStatus> {
  try {
    const res = await opencodeFetch('/console/api/websearch/provider', { method: 'GET' });
    const data = (await res.json()) as { provider?: string; enabled?: boolean };
    return {
      available: data.enabled !== false,
      provider: data.provider ?? 'opencode',
      estimatedCostPerRunUsd: 0.04, // up to 4 queries × $0.01
    };
  } catch {
    return { available: false, estimatedCostPerRunUsd: 0.04 };
  }
}

async function runSingleWebSearch(
  query: string,
): Promise<Array<{ title: string; url: string; snippet: string }>> {
  const res = await opencodeFetch('/console/api/websearch', {
    method: 'POST',
    body: JSON.stringify({ query, limit: 8 }),
  });
  const json = await res.json();
  const parsed = WebSearchResponseSchema.parse(json);
  const items = parsed.results.length > 0 ? parsed.results : parsed.data;
  return items.slice(0, 8).map((item) => ({
    title: item.title,
    url: item.url,
    snippet: item.snippet || item.content || '',
  }));
}

/**
 * RF-9: Orchestrates up to 4 targeted OpenCode Web Search queries
 * (Glassdoor, LinkedIn, company culture, interview tips) and synthesizes
 * a structured JobResearchReport validated with Zod.
 */
export async function researchJobPosting(job: JobPosting): Promise<JobResearchReport> {
  const queries = [
    `${job.company} Glassdoor avaliações prós contras salários`,
    `${job.company} LinkedIn tamanho cultura destaques recentes`,
    `${job.company} ${job.title} entrevista perguntas processo seletivo`,
    `${job.company} missão produtos engenharia tecnologia`,
  ];

  const allSources: Array<{ title: string; url: string; snippet: string }> = [];
  const seenUrls = new Set<string>();

  const results = await Promise.all(queries.map((query) => runSingleWebSearch(query)));
  for (const hits of results) {
    for (const hit of hits) {
      if (!seenUrls.has(hit.url)) {
        seenUrls.add(hit.url);
        allSources.push(hit);
      }
    }
  }

  const settings = useSettingsStore.getState();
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

  const raw = await opencodeChatCompletion({
    model: settings.llmModel,
    system,
    user,
    temperature: 0.2,
  });

  const parsed = ResearchReportContentSchema.parse(extractJsonFromText(raw));

  const report: JobResearchReport = {
    id: job.id,
    jobId: job.id,
    ...parsed,
    sources: allSources.slice(0, 20),
    generatedAt: Date.now(),
  };

  await db.researchReports.put(report);
  await db.jobs.update(job.id, { researchReportId: report.id, updatedAt: Date.now() });

  return report;
}
