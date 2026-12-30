import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileBarChart2,
  Loader2,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { evaluateResumeJobMatchDetailed } from '@/services/opencode/classifier';
import { useJob, useResume, useReviewRuns } from '@/services/storage/hooks';

function scoreBadgeClass(score: number): string {
  if (score >= 80) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
  }
  if (score >= 60) {
    return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
  }
  return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
}

export default function JobResumeReviewsRoute() {
  const { jobId, resumeId } = useParams();
  const navigate = useNavigate();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<null | string>(null);

  const job = useJob(jobId);
  const resume = useResume(resumeId);
  const runs = useReviewRuns(jobId, resumeId);

  const handleRunNewReview = async () => {
    if (!job || !resume) return;
    setError(null);
    setRunning(true);
    try {
      const { reviewRun } = await evaluateResumeJobMatchDetailed(job, resume, {
        forceRefresh: true,
      });
      if (reviewRun) {
        navigate(`/jobs/${job.id}/resume/${resume.id}/reviews/${reviewRun.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao executar nova avaliação.');
    } finally {
      setRunning(false);
    }
  };

  if (job === undefined || resume === undefined || runs === undefined) {
    return (
      <div className="page-container p-6 text-sm text-slate-500 dark:text-slate-400">
        Carregando histórico de avaliações…
      </div>
    );
  }

  if (!job || !resume) {
    return (
      <div className="page-container p-6 space-y-3">
        <p className="text-sm text-slate-700 dark:text-slate-300">
          Vaga ou currículo não encontrado.
        </p>
        <Link
          className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs no-underline')}
          to="/jobs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Vagas
        </Link>
      </div>
    );
  }

  return (
    <div className="page-container p-4 sm:p-6 space-y-5">
      {/* Breadcrumb / Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Link
              className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 no-underline text-inherit"
              to={`/jobs/${job.id}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {job.title}
            </Link>
            <span>/</span>
            <Link
              className="hover:text-teal-700 dark:hover:text-teal-400 no-underline text-inherit"
              to={`/resumes/${resume.id}`}
            >
              {resume.title}
            </Link>
          </div>
          <h1 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
            <FileBarChart2 className="h-5 w-5 text-teal-700 dark:text-teal-400" />
            Histórico de Avaliações
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Relatórios estruturados de aderência entre <strong>{resume.title}</strong> e{' '}
            <strong>
              {job.title} ({job.company})
            </strong>
            .
          </p>
        </div>

        <button
          className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1.5')}
          disabled={running}
          onClick={handleRunNewReview}
          type="button"
        >
          {running ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Avaliando…
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Nova Avaliação
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </div>
      )}

      {runs.length === 0 ? (
        <div className={cx(cardStyles(), 'p-8 text-center space-y-3')}>
          <FileBarChart2 className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Nenhuma avaliação registrada ainda para este par.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clique em <strong>Nova Avaliação</strong> para gerar um relatório estruturado com pontos
            fortes, lacunas e ações recomendadas.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {runs.map((run, idx) => {
            const previous = runs[idx + 1];
            const delta = previous ? run.scorePercent - previous.scorePercent : null;

            return (
              <Link
                className={cx(
                  cardStyles(),
                  'block p-4 transition-colors hover:border-teal-300 dark:hover:border-teal-700 no-underline text-inherit',
                )}
                key={run.id}
                to={`/jobs/${job.id}/resume/${resume.id}/reviews/${run.id}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`${badgeStyles()} border text-sm font-bold px-2.5 py-0.5 ${scoreBadgeClass(
                          run.scorePercent,
                        )}`}
                      >
                        {run.scorePercent}%
                      </span>

                      {delta !== null && delta !== 0 && (
                        <span
                          className={`${badgeStyles()} border text-[11px] font-semibold ${
                            delta > 0
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {delta > 0 ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {delta > 0 ? `+${delta}%` : `${delta}%`}
                        </span>
                      )}

                      {idx === 0 && (
                        <span
                          className={cx(
                            badgeStyles(),
                            'bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
                          )}
                        >
                          Mais recente
                        </span>
                      )}

                      {run.usedMasterProfile && (
                        <span
                          className={cx(
                            badgeStyles(),
                            'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
                          )}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          Currículo Mestre
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {run.verdictSummary}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(run.evaluatedAt).toLocaleString('pt-BR')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        {run.strengths.length} ponto(s) forte(s)
                      </span>
                      <span>{run.suggestions.length} melhoria(s)</span>
                      <span className="font-mono">{run.modelUsed}</span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 shrink-0 self-center">
                    Ver relatório
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
