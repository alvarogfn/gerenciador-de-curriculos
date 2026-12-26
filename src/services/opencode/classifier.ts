import { z } from 'zod';
import { db } from '@/db/database';
import { computeContentHash } from '@/services/storage/resumeRepository';
import { useSettingsStore } from '@/stores/settingsStore';
import type { JobPosting, MatchEvaluation, ResumeDocument } from '@/types/domain';
import { extractJsonFromText, opencodeChatCompletion, opencodeFetch } from './transport';

const SuggestionSchema = z.object({
  id: z.string().optional(),
  category: z.enum(['keyword', 'experience', 'metrics', 'structure', 'accessibility']).default('keyword'),
  severity: z.enum(['high', 'medium', 'low']).default('medium'),
  title: z.string().min(1),
  rationale: z.string().min(1),
  suggestedPrompt: z.string().min(1),
});

const MatchResponseSchema = z.object({
  scorePercent: z.number().min(0).max(100),
  breakdown: z.object({
    skillsMatch: z.number().min(0).max(100),
    experienceMatch: z.number().min(0).max(100),
    seniorityMatch: z.number().min(0).max(100),
    domainMatch: z.number().min(0).max(100),
  }),
  matchedKeywords: z.array(z.string()).default([]),
  missingKeywords: z.array(z.string()).default([]),
  suggestions: z.array(SuggestionSchema).default([]),
});

/**
 * Attempts to query OpenCode Decision Models (/inference/systemone/v1/systemone)
 * for a calibrated objective score. Falls back gracefully if schema differs or unavailable.
 */
async function tryDecisionModelScore(
  job: JobPosting,
  resumeText: string,
  decisionModel: string,
): Promise<number | null> {
  try {
    const res = await opencodeFetch('/inference/systemone/v1/systemone', {
      method: 'POST',
      body: JSON.stringify({
        model: decisionModel,
        state: `VAGA: ${job.title} @ ${job.company}\n${job.description.slice(0, 4000)}\n\nCURRICULO:\n${resumeText.slice(0, 6000)}`,
        questions: {
          aderencia: {
            type: 'score',
            question: 'Qual o nível de aderência técnica e de experiência do currículo para esta vaga (0 a 100)?',
          },
        },
      }),
    });
    const data = (await res.json()) as Record<string, unknown>;
    const rawScore =
      (data as { answers?: { aderencia?: number | { score?: number } } }).answers?.aderencia ??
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
  overrideResumeText?: string;
  forceRefresh?: boolean;
  persistToDb?: boolean;
}

export async function evaluateResumeJobMatch(
  job: JobPosting,
  resume: ResumeDocument,
  options: EvaluateMatchOptions = {},
): Promise<MatchEvaluation> {
  const resumeText = (options.overrideResumeText ?? (resume.plainTextCache || resume.typstCode)).trim();
  const contentHash = await computeContentHash(`${job.id}::${job.description}::${resumeText}`);
  const matchId = `${job.id}::${resume.id}`;

  if (!options.forceRefresh && !options.overrideResumeText) {
    const cached = await db.matches.get(matchId);
    if (cached && cached.resumeContentHash === contentHash) {
      return cached;
    }
  }

  const settings = useSettingsStore.getState();
  const decisionScore = await tryDecisionModelScore(job, resumeText, settings.decisionModel);

  const systemPrompt = [
    'Você é um especialista sênior em recrutamento técnico e otimização de currículos para ATS.',
    'Analise a aderência entre o currículo e a vaga e responda EXCLUSIVAMENTE em JSON válido (sem markdown extra).',
    'Formato obrigatório:',
    '{',
    '  "scorePercent": number (0-100),',
    '  "breakdown": { "skillsMatch": number, "experienceMatch": number, "seniorityMatch": number, "domainMatch": number },',
    '  "matchedKeywords": string[],',
    '  "missingKeywords": string[],',
    '  "suggestions": [{ "category": "keyword"|"experience"|"metrics"|"structure"|"accessibility", "severity": "high"|"medium"|"low", "title": string, "rationale": string, "suggestedPrompt": string }]',
    '}',
    'Cada suggestedPrompt deve ser uma instrução prática em português para editar o currículo em Typst.',
  ].join('\n');

  const userPrompt = [
    `## Vaga: ${job.title} — ${job.company}`,
    job.location ? `Localização: ${job.location}` : '',
    job.description,
    '',
    `## Currículo: ${resume.title}`,
    resumeText,
  ].join('\n');

  let raw = await opencodeChatCompletion({
    model: settings.llmModel,
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.1,
  });

  let parsed: z.infer<typeof MatchResponseSchema>;
  try {
    parsed = MatchResponseSchema.parse(extractJsonFromText(raw));
  } catch {
    // 1 automatic JSON repair attempt
    raw = await opencodeChatCompletion({
      model: settings.llmModel,
      system: 'Corrija o texto a seguir para retornar APENAS JSON válido seguindo exatamente o schema solicitado.',
      user: raw,
      temperature: 0,
    });
    parsed = MatchResponseSchema.parse(extractJsonFromText(raw));
  }

  const finalScore = decisionScore !== null ? decisionScore : Math.round(parsed.scorePercent);
  const evaluation: MatchEvaluation = {
    id: matchId,
    jobId: job.id,
    resumeId: resume.id,
    resumeContentHash: contentHash,
    scorePercent: finalScore,
    breakdown: {
      skillsMatch: Math.round(parsed.breakdown.skillsMatch),
      experienceMatch: Math.round(parsed.breakdown.experienceMatch),
      seniorityMatch: Math.round(parsed.breakdown.seniorityMatch),
      domainMatch: Math.round(parsed.breakdown.domainMatch),
    },
    matchedKeywords: parsed.matchedKeywords,
    missingKeywords: parsed.missingKeywords,
    suggestions: parsed.suggestions.map((s, idx) => ({
      ...s,
      id: s.id ?? `${matchId}-s-${idx}`,
    })),
    modelUsed: decisionScore !== null ? `${settings.decisionModel} + ${settings.llmModel}` : settings.llmModel,
    evaluatedAt: Date.now(),
  };

  if (options.persistToDb !== false) {
    await db.matches.put(evaluation);
  }

  return evaluation;
}
