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

export type MatchEvaluationMode = 'both' | 'classifier' | 'llm';

interface MatchBreakdown {
  domainMatch: number;
  experienceMatch: number;
  seniorityMatch: number;
  skillsMatch: number;
}

function computeStrictWeightedScore(breakdown: MatchBreakdown, llmScorePercent: number): number {
  const weighted =
    breakdown.skillsMatch * 0.4 +
    breakdown.experienceMatch * 0.25 +
    breakdown.domainMatch * 0.25 +
    breakdown.seniorityMatch * 0.1;
  const boundedLlm = Math.max(0, Math.min(100, llmScorePercent));
  let score = Math.round(weighted * 0.85 + boundedLlm * 0.15);

  if (breakdown.domainMatch <= 20 && breakdown.skillsMatch <= 25) {
    score = Math.min(score, Math.round(weighted), 18);
  } else if (breakdown.domainMatch <= 30) {
    score = Math.min(score, 35);
  }

  return Math.max(0, Math.min(100, score));
}

function getClassifierLabel(): string {
  const { ai } = useSettingsStore.getState();
  return ai.local.enableLocalClassifier
    ? `webgpu:${ai.local.classifierModelId}`
    : `${ai.api.classifierProvider}:${ai.api.classifierModelId || ai.api.llmModelId}`;
}

function getLlmLabel(): string {
  const { ai } = useSettingsStore.getState();
  return ai.local.enableLocalLlm
    ? `webgpu:${ai.local.llmModelId}`
    : `${ai.api.llmProvider}:${ai.api.llmModelId}`;
}

async function runClassifierScore(job: JobPosting, resumeText: string): Promise<number> {
  const result = await routeClassify({
    labels: [
      {
        description: `Candidato da mesma profissão/área e com formação e requisitos técnicos obrigatórios compatíveis com: ${job.title} @ ${job.company}. ${job.description.slice(0, 1800)}`,
        id: 'strong',
        label: 'Aderência direta na mesma profissão e requisitos obrigatórios',
      },
      {
        description: `Candidato de área correlata com aderência parcial aos requisitos técnicos de ${job.title}.`,
        id: 'partial',
        label: 'Aderência parcial ou área correlata',
      },
      {
        description:
          'Profissão/área diferente, falta formação obrigatória ou compatibilidade apenas superficial (ex.: mesma cidade, idioma ou soft skills genéricas).',
        id: 'unrelated',
        label: 'Sem aderência / profissão diferente',
      },
    ],
    multiLabel: false,
    text: resumeText.slice(0, 4000),
  });

  const strongScore = result.scores.find((s) => s.id === 'strong')?.score ?? 0;
  const partialScore = result.scores.find((s) => s.id === 'partial')?.score ?? 0;
  const unrelatedScore = result.scores.find((s) => s.id === 'unrelated')?.score ?? 0;

  if (!Number.isFinite(strongScore)) return 0;

  const rawPercent = (strongScore * 100 + partialScore * 35) * (1 - unrelatedScore * 0.6);
  return Math.max(0, Math.min(100, Math.round(rawPercent)));
}

async function tryClassifierScore(job: JobPosting, resumeText: string): Promise<null | number> {
  try {
    return await runClassifierScore(job, resumeText);
  } catch {
    return null;
  }
}

export interface EvaluateMatchOptions {
  forceRefresh?: boolean;
  locale?: 'en' | 'pt';
  mode?: MatchEvaluationMode;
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

  const mode: MatchEvaluationMode = options.mode ?? 'both';
  const resumeText = (
    options.overrideResumeText ??
    (resume.plainTextCache || resume.typstCode)
  ).trim();
  const executionSig = buildMatchExecutionSignature();
  const contentHash = await computeContentHash(
    `${job.id}::${job.description}::${resumeText}::${executionSig}::mode:${mode}`,
  );
  const matchId = `${job.id}::${resume.id}`;

  if (!options.forceRefresh && !options.overrideResumeText) {
    const cached = await db.matches.get(matchId);
    if (cached && cached.resumeContentHash === contentHash) {
      return { evaluation: cached };
    }
  }

  const now = Date.now();
  const classifierLabel = getClassifierLabel();
  const llmLabel = getLlmLabel();

  if (mode === 'classifier') {
    const scorePercent = await runClassifierScore(job, resumeText);
    const evaluation: MatchEvaluation = {
      breakdown: {
        domainMatch: 0,
        experienceMatch: 0,
        seniorityMatch: 0,
        skillsMatch: 0,
      },
      evaluatedAt: now,
      id: matchId,
      jobId: job.id,
      matchedKeywords: [],
      missingKeywords: [],
      modelUsed: `classifier:${classifierLabel}`,
      resumeContentHash: contentHash,
      resumeId: resume.id,
      scorePercent,
      suggestions: [],
    };

    if (options.persistToDb !== false) {
      await db.matches.put(evaluation);
    }

    return { evaluation };
  }

  const masterProfile = await db.masterProfile.get('default');
  const useMaster = hasMasterProfileContent(masterProfile);
  const masterContext = useMaster && masterProfile ? formatMasterResumeForAI(masterProfile) : '';

  const decisionScore = mode === 'both' ? await tryClassifierScore(job, resumeText) : null;
  const outputLanguage = options.locale === 'en' ? 'inglês (en-US)' : 'português (pt-BR)';

  const systemPrompt = [
    'Você é um motor rigoroso de triagem e ranqueamento competitivo de ATS (como Gupy, Indeed, Mindsight e Monday).',
    'Avalie a aderência ABSOLUTA do currículo à vaga comparando com candidatos reais do mercado para esta função específica.',
    'NÃO avalie de forma relativa a outros currículos do usuário: se a vaga for de outra área/profissão, a nota deve tender a 0%.',
    'Rubrica obrigatória e rígida de pontuação (scorePercent):',
    '- 0% a 15%: profissão/área não relacionada ou ausência de formação obrigatória. Coincidência de cidade, idioma ou soft skills genéricas NÃO conta.',
    '- 16% a 39%: área adjacente ou faltam a maioria dos requisitos técnicos/obrigatórios da vaga.',
    '- 40% a 59%: aderência parcial, com lacunas relevantes em requisitos obrigatórios frente a outros candidatos.',
    '- 60% a 79%: boa aderência, atende a maior parte dos requisitos centrais e competiria bem na triagem.',
    '- 80% a 100%: aderência forte/excepcional em domínio, stack, experiência prática e senioridade.',
    'O scorePercent DEVE ser coerente com a média ponderada do breakdown (skillsMatch 40%, experienceMatch 25%, domainMatch 25%, seniorityMatch 10%).',
    'Analise e responda EXCLUSIVAMENTE em JSON válido (sem markdown extra).',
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

  const breakdown: MatchBreakdown = {
    domainMatch: Math.round(parsed.breakdown.domainMatch),
    experienceMatch: Math.round(parsed.breakdown.experienceMatch),
    seniorityMatch: Math.round(parsed.breakdown.seniorityMatch),
    skillsMatch: Math.round(parsed.breakdown.skillsMatch),
  };

  const strictLlmScore = computeStrictWeightedScore(breakdown, parsed.scorePercent);
  const finalScore =
    mode === 'both' && decisionScore !== null
      ? strictLlmScore < 35
        ? strictLlmScore
        : Math.round(strictLlmScore * 0.8 + decisionScore * 0.2)
      : strictLlmScore;

  const modelUsed =
    mode === 'both' && decisionScore !== null
      ? `both:${classifierLabel} + ${llmLabel}`
      : `llm:${llmLabel}`;

  const suggestions = parsed.suggestions.map((s, idx) => ({
    ...s,
    id: s.id ?? `${matchId}-s-${idx}`,
  }));

  const evaluation: MatchEvaluation = {
    breakdown,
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
