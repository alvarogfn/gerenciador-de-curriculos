import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileBarChart2,
  ShieldCheck,
  Wand2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useJob, useResume, useReviewRun } from '@/services/storage/hooks';

function scoreColor(score: number): string {
  if (score >= 80) return '#059669';
  if (score >= 60) return '#d97706';
  return '#e11d48';
}

function scoreBadgeClass(score: number): string {
  if (score >= 80) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
  }
  if (score >= 60) {
    return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
  }
  return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
}

const SEVERITY_META = {
  high: {
    className:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    label: 'Alta prioridade',
  },
  low: {
    className:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    label: 'Baixa',
  },
  medium: {
    className:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    label: 'Média',
  },
} as const;

const CATEGORY_LABELS: Record<string, string> = {
  accessibility: 'Acessibilidade',
  domain: 'Domínio',
  experience: 'Experiência',
  keyword: 'Palavra-chave',
  metrics: 'Métricas',
  seniority: 'Senioridade',
  structure: 'Estrutura',
};

export default function JobResumeReviewDetailRoute() {
  const { jobId, resumeId, reviewId } = useParams();
  const [copiedId, setCopiedId] = useState<null | string>(null);

  const job = useJob(jobId);
  const resume = useResume(resumeId);
  const run = useReviewRun(reviewId);

  const handleCopyPrompt = async (id: string, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (job === undefined || resume === undefined || run === undefined) {
    return (
      <div className="page-container p-6 text-sm text-slate-500 dark:text-slate-400">
        Carregando relatório…
      </div>
    );
  }

  if (!run || !job || !resume) {
    return (
      <div className="page-container p-6 space-y-3">
        <p className="text-sm text-slate-700 dark:text-slate-300">Relatório não encontrado.</p>
        <Link
          className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs no-underline')}
          to={jobId && resumeId ? `/jobs/${jobId}/resume/${resumeId}/reviews` : '/jobs'}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Avaliações
        </Link>
      </div>
    );
  }

  const metrics = [
    { label: 'Skills', value: run.breakdown.skillsMatch },
    { label: 'Experiência', value: run.breakdown.experienceMatch },
    { label: 'Senioridade', value: run.breakdown.seniorityMatch },
    { label: 'Domínio', value: run.breakdown.domainMatch },
  ];

  return (
    <div className="page-container p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-400 no-underline"
            to={`/jobs/${job.id}/resume/${resume.id}/reviews`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao histórico de avaliações
          </Link>
          <h1 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
            <FileBarChart2 className="h-5 w-5 text-teal-700 dark:text-teal-400" />
            Relatório Estruturado de Aderência
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>
              <strong>{resume.title}</strong> ↔ <strong>{job.title}</strong> ({job.company})
            </span>
            <span className="inline-flex items-center gap-1 text-[11px]">
              <Calendar className="h-3 w-3" />
              {new Date(run.evaluatedAt).toLocaleString('pt-BR')}
            </span>
          </div>
        </div>

        <Link
          className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1.5 no-underline')}
          to={`/jobs/${job.id}/tailor?baseResumeId=${resume.id}`}
        >
          <Wand2 className="h-3.5 w-3.5" />
          Ajustar Currículo no Estúdio
        </Link>
      </div>

      {/* Executive Summary Card */}
      <section className={cx(cardStyles(), 'p-5 space-y-4')}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`${badgeStyles()} border text-xl font-bold px-3.5 py-1 ${scoreBadgeClass(
                  run.scorePercent,
                )}`}
              >
                {run.scorePercent}%
              </span>
              {run.usedMasterProfile ? (
                <span
                  className={cx(
                    badgeStyles(),
                    'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Validado com Currículo Mestre
                </span>
              ) : (
                <span
                  className={cx(
                    badgeStyles(),
                    'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
                  )}
                >
                  Sem Currículo Mestre vinculado
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {run.verdictSummary}
            </p>
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Modelo: {run.modelUsed}
            </p>
          </div>
        </div>

        {/* 4 Breakdown Bars */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          {metrics.map((m) => (
            <div className="space-y-1.5" key={m.label}>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">{m.label}</span>
                <strong className="text-slate-900 dark:text-slate-100">{m.value}%</strong>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ backgroundColor: scoreColor(m.value), width: `${m.value}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Keywords Comparison */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={cx(cardStyles(), 'p-4 space-y-2.5')}>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Palavras-chave presentes ({run.matchedKeywords.length})
          </h2>
          {run.matchedKeywords.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Nenhuma identificada.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {run.matchedKeywords.map((kw) => (
                <span
                  className={cx(
                    badgeStyles(),
                    'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
                  )}
                  key={kw}
                >
                  {kw}
                </span>
              ))}
            </div>
          )}
        </section>

        <section className={cx(cardStyles(), 'p-4 space-y-2.5')}>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-400">
            <XCircle className="h-4 w-4" />
            Palavras-chave ausentes ({run.missingKeywords.length})
          </h2>
          {run.missingKeywords.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Nenhuma lacuna crítica.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {run.missingKeywords.map((kw) => (
                <span
                  className={cx(
                    badgeStyles(),
                    'border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
                  )}
                  key={kw}
                >
                  {kw}
                </span>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Strengths vs Improvements */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* O que está bom */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            O que está bom ({run.strengths.length})
          </h2>
          {run.strengths.length === 0 ? (
            <div className={cx(cardStyles(), 'p-4 text-xs text-slate-500 dark:text-slate-400')}>
              Esta avaliação não listou pontos fortes separados. Execute uma nova avaliação para
              obter a análise detalhada.
            </div>
          ) : (
            <div className="space-y-2.5">
              {run.strengths.map((st) => (
                <div
                  className={cx(cardStyles(), 'p-4 space-y-1.5 border-l-4 border-l-emerald-500')}
                  key={st.id}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {st.title}
                    </h3>
                    <span
                      className={cx(
                        badgeStyles(),
                        'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
                      )}
                    >
                      {CATEGORY_LABELS[st.category] ?? st.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{st.evidence}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* O que precisa melhorar */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            O que precisa melhorar ({run.suggestions.length})
          </h2>
          {run.suggestions.length === 0 ? (
            <div className={cx(cardStyles(), 'p-4 text-xs text-slate-500 dark:text-slate-400')}>
              Nenhuma melhoria pendente foi apontada nesta avaliação.
            </div>
          ) : (
            <div className="space-y-2.5">
              {run.suggestions.map((s) => {
                const sev = SEVERITY_META[s.severity];
                return (
                  <div
                    className={cx(cardStyles(), 'p-4 space-y-2 border-l-4 border-l-amber-500')}
                    key={s.id}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {s.title}
                      </h3>
                      <div className="flex items-center gap-1.5">
                        <span className={`${badgeStyles()} border ${sev.className}`}>
                          {sev.label}
                        </span>
                        <span
                          className={cx(
                            badgeStyles(),
                            'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
                          )}
                        >
                          {CATEGORY_LABELS[s.category] ?? s.category}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300">{s.rationale}</p>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 flex items-start justify-between gap-2 dark:border-slate-700 dark:bg-slate-800/60">
                      <p className="text-[11px] font-mono text-slate-700 dark:text-slate-300">
                        {s.suggestedPrompt}
                      </p>
                      <button
                        className={cx(
                          buttonStyles({ variant: 'ghost' }),
                          'text-[11px] py-1 px-2 shrink-0',
                        )}
                        onClick={() => handleCopyPrompt(s.id, s.suggestedPrompt)}
                        title="Copiar instrução para o editor"
                        type="button"
                      >
                        {copiedId === s.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copiar
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
