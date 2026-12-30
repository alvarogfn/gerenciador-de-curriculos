import { z } from 'zod';
import { db } from '@/db/database';
import {
  formatMasterResumeForAI,
  hasMasterProfileContent,
} from '@/services/storage/master-resume-export';
import { buildMatchExecutionSignature } from '@/services/ai/hybrid-router';
import { computeContentHash } from '@/services/storage/resume-repository';
import { useSettingsStore } from '@/stores/settings-store';
import type { JobPosting, MatchEvaluation, ResumeDocument, ReviewRun } from '@/types/domain';
import { extractJsonFromText, opencodeChatCompletion, opencodeFetch } from './transport';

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

async function tryDecisionModelScore(
  job: JobPosting,
  resumeText: string,
  decisionModel: string,
): Promise<null | number> {
  try {
    const res = await opencodeFetch('/inference/systemone/v1/systemone', {
      body: JSON.stringify({
        model: decisionModel,
        questions: {
          aderencia: {
            question:
              'Qual o nível de aderência técnica e de experiência do currículo para esta vaga (0 a 100)?',
            type: 'score',
          },
        },
        state: `VAGA: ${job.title} @ ${job.company}\n${job.description.slice(0, 4000)}\n\nCURRICULO:\n${resumeText.slice(0, 6000)}`,
      }),
      method: 'POST',
    });
    const data = (await res.json()) as Record<string, unknown>;
    const rawScore =
      (data as { answers?: { aderencia?: { score?: number } | number } }).answers?.aderencia ??
      (data as { score?: number }).score;
    const value = typeof rawScore === 'number' ? rawScore : rawScore?.score;
    if (typeof value === 'number' && Number.isFinite(value)) {
      const normalized = value <= 1 ? value * 100 : value;
      return Math.max(0, Math.min(100, Math.round(normalized)));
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
  const decisionScore = await tryDecisionModelScore(job, resumeText, settings.decisionModel);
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

  let raw = await opencodeChatCompletion({
    model: settings.llmModel,
    system: systemPrompt,
    temperature: 0.1,
    user: userPrompt,
  });

  let parsed: z.infer<typeof MatchResponseSchema>;
  try {
    parsed = MatchResponseSchema.parse(extractJsonFromText(raw));
  } catch {
    raw = await opencodeChatCompletion({
      model: settings.llmModel,
      system:
        'Corrija o texto a seguir para retornar APENAS JSON válido seguindo exatamente o schema solicitado.',
      temperature: 0,
      user: raw,
    });
    parsed = MatchResponseSchema.parse(extractJsonFromText(raw));
  }

  const finalScore = decisionScore !== null ? decisionScore : Math.round(parsed.scorePercent);
  const now = Date.now();
  const modelUsed =
    decisionScore !== null ? `${settings.decisionModel} + ${settings.llmModel}` : settings.llmModel;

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
