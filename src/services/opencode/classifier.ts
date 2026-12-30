import { z } from 'zod';
import { zodToPortableJsonSchema } from 'libraries/ai-gateway';
import { db } from '@/db/database';
import {
  buildMatchExecutionSignature,
  routeClassify,
  routeGenerate,
} from '@/services/ai/hybrid-router';
import {
  formatMasterResumeForAI,
  hasMasterProfileContent,
} from '@/services/storage/master-resume-export';
import { computeContentHash } from '@/services/storage/resume-repository';
import { useSettingsStore } from '@/stores/settings-store';
import type { JobPosting, MatchEvaluation, ResumeDocument, ReviewRun } from '@/types/domain';
import { extractJsonFromText } from './transport';

const StrengthSchema = z.object({
  category: z
    .enum(['keyword', 'experience', 'metrics', 'structure', 'seniority', 'domain'])
    .default('experience'),
  evidence: z.string().min(1),
  id: z.string().optional(),
  title: z.string().min(1),
});

const SuggestionSchema = z.object({
  category: z
    .enum(['keyword', 'experience', 'metrics', 'structure', 'accessibility'])
    .default('keyword'),
  id: z.string().optional(),
  rationale: z.string().min(1),
  severity: z.enum(['high', 'medium', 'low']).default('medium'),
  suggestedPrompt: z.string().min(1),
  title: z.string().min(1),
});

const MatchResponseSchema = z.object({
  breakdown: z.object({
    domainMatch: z.number().min(0).max(100),
    experienceMatch: z.number().min(0).max(100),
    seniorityMatch: z.number().min(0).max(100),
    skillsMatch: z.number().min(0).max(100),
  }),
  matchedKeywords: z.array(z.string()).default([]),
  missingKeywords: z.array(z.string()).default([]),
  scorePercent: z.number().min(0).max(100),
  strengths: z.array(StrengthSchema).optional().default([]),
  suggestions: z.array(SuggestionSchema).default([]),
  verdictSummary: z.string().optional().default(''),
});

const MatchJsonSchema = zodToPortableJsonSchema(MatchResponseSchema);

async function tryClassifierScore(job: JobPosting, resumeText: string): Promise<null | number> {
  try {
    const result = await routeClassify({
      labels: [
        {
          description: `${job.title} @ ${job.company}. ${job.description.slice(0, 2000)}`,
          id: 'match',
          label: 'Strong match for this job posting',
        },
        {
          description: 'Weak or unrelated fit for this job posting.',
          id: 'mismatch',
          label: 'Poor match for this job posting',
        },
      ],
      multiLabel: true,
      text: resumeText.slice(0, 4000),
    });
    const matchEntry = result.scores.find((s) => s.id === 'match');
    if (matchEntry && Number.isFinite(matchEntry.score)) {
      return Math.max(0, Math.min(100, Math.round(matchEntry.score * 100)));
    }
    return null;
  } catch {
    return null;
  }
}

export interface EvaluateMatchOptions {
  forceRefresh?: boolean;
  locale?: 'en' | 'pt';
  overrideResumeText?: string;
  persistToDb?: boolean;
}

export interface EvaluateMatchWithRunResult {
  evaluation: MatchEvaluation;
  reviewRun?: ReviewRun;
}

export async function evaluateResumeJobMatchDetailed(
  job: JobPosting,
  resume: ResumeDocument,
  options: EvaluateMatchOptions = {},
): Promise<EvaluateMatchWithRunResult> {
  if (job.appliedResumeId) {
    throw new Error(
      'Esta vaga está congelada com um currículo vinculado. Desvincule o currículo para avaliar a aderência novamente.',
    );
  }

  const resumeText = (
    options.overrideResumeText ??
    (resume.plainTextCache || resume.typstCode)
  ).trim();
  const executionSig = buildMatchExecutionSignature();
  const contentHash = await computeContentHash(
    `${job.id}::${job.description}::${resumeText}::${executionSig}`,
  );
  const matchId = `${job.id}::${resume.id}`;

  if (!options.forceRefresh && !options.overrideResumeText) {
    const cached = await db.matches.get(matchId);
    if (cached && cached.resumeContentHash === contentHash) {
      return { evaluation: cached };
    }
  }

  const masterProfile = await db.masterProfile.get('default');
  const useMaster = hasMasterProfileContent(masterProfile);
  const masterContext = useMaster && masterProfile ? formatMasterResumeForAI(masterProfile) : '';

  const settings = useSettingsStore.getState();
  const decisionScore = await tryClassifierScore(job, resumeText);
  const outputLanguage = options.locale === 'en' ? 'inglês (en-US)' : 'português (pt-BR)';

  const systemPrompt = [
    'Você é um especialista sênior em recrutamento técnico e otimização de currículos para ATS.',
    'Analise a aderência entre o currículo e a vaga e responda EXCLUSIVAMENTE em JSON válido (sem markdown extra).',
    'NÃO escreva texto corrido longo; estruture pontos fortes e lacunas em itens objetivos.',
    `Escreva os valores textuais (verdictSummary, title, evidence, rationale, suggestedPrompt) em ${outputLanguage}, mantendo as chaves JSON exatamente como especificadas.`,
    useMaster
      ? 'Use o Currículo Mestre como FONTE DA VERDADE. Não sugira adicionar experiências, datas ou habilidades que não existam no Currículo Mestre.'
      : '',
    'Formato obrigatório:',
    '{',
    '  "scorePercent": number (0-100),',
    '  "verdictSummary": string (1 frase curta objetiva),',
    '  "breakdown": { "skillsMatch": number, "experienceMatch": number, "seniorityMatch": number, "domainMatch": number },',
    '  "strengths": [{ "category": "keyword"|"experience"|"metrics"|"structure"|"seniority"|"domain", "title": string, "evidence": string }],',
    '  "matchedKeywords": string[],',
    '  "missingKeywords": string[],',
    '  "suggestions": [{ "category": "keyword"|"experience"|"metrics"|"structure"|"accessibility", "severity": "high"|"medium"|"low", "title": string, "rationale": string, "suggestedPrompt": string }]',
    '}',
    `Cada suggestedPrompt deve ser uma instrução prática em ${outputLanguage} para editar o currículo em Typst.`,
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = [
    `## Vaga: ${job.title} — ${job.company}`,
    job.location ? `Localização: ${job.location}` : '',
    job.description,
    '',
    `## Currículo avaliado: ${resume.title}`,
    resumeText,
    masterContext
      ? `\n## Currículo Mestre (Fonte da Verdade — não alucinar fora disto):\n${masterContext}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const initialRes = await routeGenerate({
    jsonSchema: MatchJsonSchema,
    messages: [
      { content: systemPrompt, role: 'system' },
      { content: userPrompt, role: 'user' },
    ],
    schemaName: 'match_evaluation',
  });

  let parsed: z.infer<typeof MatchResponseSchema>;
  try {
    parsed = MatchResponseSchema.parse(extractJsonFromText(initialRes.text));
  } catch {
    const fixRes = await routeGenerate({
      jsonSchema: MatchJsonSchema,
      messages: [
        {
          content:
            'Corrija o texto a seguir para retornar APENAS JSON válido seguindo exatamente o schema solicitado.',
          role: 'system',
        },
        { content: initialRes.text, role: 'user' },
      ],
      schemaName: 'match_evaluation',
    });
    parsed = MatchResponseSchema.parse(extractJsonFromText(fixRes.text));
  }

  const finalScore = decisionScore !== null ? decisionScore : Math.round(parsed.scorePercent);
  const now = Date.now();
  const llmLabel = settings.ai.local.enableLocalLlm
    ? `webgpu:${settings.ai.local.llmModelId}`
    : `${settings.ai.api.llmProvider}:${settings.ai.api.llmModelId}`;
  const modelUsed =
    decisionScore !== null
      ? `${settings.ai.local.enableLocalClassifier ? `webgpu:${settings.ai.local.classifierModelId}` : settings.ai.api.classifierProvider} + ${llmLabel}`
      : llmLabel;

  const suggestions = parsed.suggestions.map((s, idx) => ({
    ...s,
    id: s.id ?? `${matchId}-s-${idx}`,
  }));

  const evaluation: MatchEvaluation = {
    breakdown: {
      domainMatch: Math.round(parsed.breakdown.domainMatch),
      experienceMatch: Math.round(parsed.breakdown.experienceMatch),
      seniorityMatch: Math.round(parsed.breakdown.seniorityMatch),
      skillsMatch: Math.round(parsed.breakdown.skillsMatch),
    },
    evaluatedAt: now,
    id: matchId,
    jobId: job.id,
    matchedKeywords: parsed.matchedKeywords,
    missingKeywords: parsed.missingKeywords,
    modelUsed,
    resumeContentHash: contentHash,
    resumeId: resume.id,
    scorePercent: finalScore,
    suggestions,
  };

  const reviewRun: ReviewRun = {
    breakdown: evaluation.breakdown,
    evaluatedAt: now,
    id: crypto.randomUUID(),
    jobId: job.id,
    matchedKeywords: parsed.matchedKeywords,
    missingKeywords: parsed.missingKeywords,
    modelUsed,
    resumeContentHash: contentHash,
    resumeId: resume.id,
    scorePercent: finalScore,
    strengths: parsed.strengths.map((st, idx) => ({
      ...st,
      id: st.id ?? `${matchId}-str-${idx}`,
    })),
    suggestions,
    usedMasterProfile: useMaster,
    verdictSummary:
      parsed.verdictSummary.trim() ||
      `Aderência estimada em ${finalScore}% com ${parsed.matchedKeywords.length} palavra(s)-chave compatíveis e ${parsed.missingKeywords.length} lacuna(s).`,
  };

  if (options.persistToDb !== false) {
    await db.transaction('rw', db.matches, db.reviewRuns, async () => {
      await db.matches.put(evaluation);
      await db.reviewRuns.put(reviewRun);
    });
  }

  return { evaluation, reviewRun };
}

export async function evaluateResumeJobMatch(
  job: JobPosting,
  resume: ResumeDocument,
  options: EvaluateMatchOptions = {},
): Promise<MatchEvaluation> {
  const { evaluation } = await evaluateResumeJobMatchDetailed(job, resume, options);
  return evaluation;
}
