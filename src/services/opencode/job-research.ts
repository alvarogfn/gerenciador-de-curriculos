import { zodToPortableJsonSchema } from 'libraries/ai-gateway';
import { z } from 'zod';
import { db } from '@/db/database';
import {
  createLinkedAbortController,
  registerCloudLlmController,
} from '@/services/ai/cloud-abort-registry';
import { routeGenerate } from '@/services/ai/hybrid-router';
import { useSettingsStore } from '@/stores/settings-store';
import type { JobPosting, JobResearchReport } from '@/types/domain';
import { extractJsonFromText } from './transport';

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

const ResearchReportJsonSchema = zodToPortableJsonSchema(ResearchReportContentSchema);

export interface WebSearchProviderStatus {
  available: boolean;
  provider?: string;
}

export async function checkWebSearchProvider(): Promise<WebSearchProviderStatus> {
  const { ai } = useSettingsStore.getState();
  if (ai.local.enableLocalLlm) {
    return { available: false, provider: 'local-webgpu' };
  }
  return {
    available: true,
    provider: ai.api.llmProvider,
  };
}

/**
 * Orchestrates company & interview research using the active AI provider's
 * web search capability via `/api/ai/generate` (never hardcoded to OpenCode).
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
    const system = [
      'Você é um analista de carreira preparando um dossiê objetivo para candidatura e entrevista.',
      'Use a busca na web para pesquisar avaliações no Glassdoor, cultura e porte no LinkedIn, missão/produtos e perguntas prováveis de entrevista.',
      'Responda EXCLUSIVAMENTE em JSON válido (sem markdown extra) seguindo o schema solicitado.',
      'Formato obrigatório:',
      '{',
      '  "companySummary": string,',
      '  "glassdoorInsights": { "summary": string, "pros": string[], "cons": string[], "salarySignals"?: string },',
      '  "linkedinInsights": { "summary": string, "companySizeOrStage"?: string, "recentHighlights": string[] },',
      '  "interviewTips": { "likelyTopics": string[], "sampleQuestions": string[], "preparationChecklist": string[] }',
      '}',
    ].join('\n');

    const user = [
      `## Vaga: ${job.title} — ${job.company}`,
      job.location ? `Localização: ${job.location}` : '',
      job.description.slice(0, 2000),
      '',
      'Pesquise e consolide:',
      `1. ${job.company} Glassdoor avaliações, prós, contras e salários`,
      `2. ${job.company} LinkedIn tamanho, estágio, cultura e destaques recentes`,
      `3. ${job.company} ${job.title} perguntas de entrevista e processo seletivo`,
      `4. ${job.company} missão, produtos e área de atuação`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await routeGenerate({
      enableWebSearch: true,
      jsonSchema: ResearchReportJsonSchema,
      messages: [
        { content: system, role: 'system' },
        { content: user, role: 'user' },
      ],
      schemaName: 'job_research_report',
      signal: controller.signal,
    });

    const parsed = ResearchReportContentSchema.parse(extractJsonFromText(response.text));

    const seenUrls = new Set<string>();
    const sources: Array<{ snippet: string; title: string; url: string }> = [];
    for (const citation of response.citations ?? []) {
      if (!citation.url || seenUrls.has(citation.url)) continue;
      seenUrls.add(citation.url);
      sources.push({
        snippet: citation.snippet ?? '',
        title: citation.title ?? citation.url,
        url: citation.url,
      });
    }

    const report: JobResearchReport = {
      id: job.id,
      jobId: job.id,
      ...parsed,
      generatedAt: Date.now(),
      sources: sources.slice(0, 20),
    };

    await db.researchReports.put(report);
    await db.jobs.update(job.id, { researchReportId: report.id, updatedAt: Date.now() });

    return report;
  } finally {
    unregister();
    cleanup();
  }
}
