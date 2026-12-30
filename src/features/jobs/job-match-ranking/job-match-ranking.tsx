import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  FileBarChart2,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
  Unlink,
  Wand2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ConfirmDialog } from '@/components/ui/confirm-dialog/confirm-dialog';
import { evaluateResumeJobMatch } from '@/services/opencode/classifier';
import {
  isJobFrozen,
  linkResumeToJob,
  unlinkResumeFromJob,
} from '@/services/storage/job-repository';
import type { JobPosting, MatchEvaluation, ResumeDocument } from '@/types/domain';

export interface JobMatchRankingProps {
  job: JobPosting;
  matches: MatchEvaluation[];
  resumes: ResumeDocument[];
}

export function JobMatchRanking({ job, matches, resumes }: JobMatchRankingProps) {
  const navigate = useNavigate();
  const [runningId, setRunningId] = useState<null | string>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [error, setError] = useState<null | string>(null);
  const [pendingLinkResume, setPendingLinkResume] = useState<null | ResumeDocument>(null);
  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);

  const frozen = isJobFrozen(job);
  const linkedResume = frozen ? resumes.find((r) => r.id === job.appliedResumeId) : undefined;
  const matchMap = new Map(matches.filter((m) => m.jobId === job.id).map((m) => [m.resumeId, m]));

  const ranked = [...resumes].sort((a, b) => {
    if (frozen) {
      if (a.id === job.appliedResumeId) return -1;
      if (b.id === job.appliedResumeId) return 1;
    }
    const sa = matchMap.get(a.id)?.scorePercent ?? -1;
    const sb = matchMap.get(b.id)?.scorePercent ?? -1;
    return sb - sa;
  });

  const handleRecalculateAll = async () => {
    if (resumes.length === 0 || frozen) return;
    setError(null);
    setRunningAll(true);
    try {
      await Promise.all(resumes.map((r) => evaluateResumeJobMatch(job, r, { forceRefresh: true })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao recalcular aderência.');
    } finally {
      setRunningAll(false);
    }
  };

  const handleRecalculateOne = async (resume: ResumeDocument) => {
    if (frozen) return;
    setError(null);
    setRunningId(resume.id);
    try {
      await evaluateResumeJobMatch(job, resume, { forceRefresh: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar currículo.');
    } finally {
      setRunningId(null);
    }
  };

  const handleConfirmLink = async () => {
    if (!pendingLinkResume) return;
    setError(null);
    setLinkBusy(true);
    try {
      await linkResumeToJob(job.id, pendingLinkResume.id);
      setPendingLinkResume(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao vincular currículo à vaga.');
    } finally {
      setLinkBusy(false);
    }
  };

  const handleConfirmUnlink = async () => {
    setError(null);
    setLinkBusy(true);
    try {
      await unlinkResumeFromJob(job.id);
      setUnlinkOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao desvincular currículo.');
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Ranking de Aderência (%)
          </h2>
          {frozen && (
            <span
              className={cx(
                badgeStyles(),
                'border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200',
              )}
            >
              <Lock className="h-3 w-3" />
              Vaga congelada
            </span>
          )}
        </div>
        <button
          className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
          disabled={runningAll || resumes.length === 0 || frozen}
          onClick={handleRecalculateAll}
          title={
            frozen
              ? 'Desvincule o currículo para reavaliar a aderência'
              : 'Recalcular aderência de todos os currículos'
          }
          type="button"
        >
          {runningAll ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Recalcular Todos
        </button>
      </div>

      {frozen && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5 font-semibold">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              Candidatura congelada com currículo vinculado
            </div>
            <p className="text-[11px] opacity-90">
              Currículo enviado:{' '}
              {linkedResume ? (
                <Link
                  className="underline font-semibold text-inherit"
                  to={`/resumes/${linkedResume.id}`}
                >
                  {linkedResume.title}
                </Link>
              ) : (
                <strong>Currículo removido</strong>
              )}
              {job.appliedAt ? ` em ${new Date(job.appliedAt).toLocaleDateString('pt-BR')}` : ''}.
              Avaliações de aderência estão pausadas.
            </p>
          </div>
          <button
            className={cx(
              buttonStyles({ variant: 'secondary' }),
              'text-xs py-1 px-2.5 border-amber-300 dark:border-amber-700',
            )}
            onClick={() => setUnlinkOpen(true)}
            type="button"
          >
            <Unlink className="h-3.5 w-3.5" />
            Desvincular
          </button>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </p>
      )}

      {ranked.length === 0 ? (
        <div className={cx(cardStyles(), 'p-4 text-xs text-slate-500 dark:text-slate-400')}>
          Nenhum currículo cadastrado ainda.
        </div>
      ) : (
        <div className="space-y-2.5">
          {ranked.map((resume) => {
            const match = matchMap.get(resume.id);
            const isBusy = runningId === resume.id;
            const isLinked = job.appliedResumeId === resume.id;

            return (
              <div
                className={`${cardStyles()} p-3.5 space-y-2.5 ${
                  isLinked
                    ? 'border-amber-400 bg-amber-50/40 dark:border-amber-600 dark:bg-amber-950/20'
                    : ''
                }`}
                key={resume.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {resume.title}
                      </span>
                      {isLinked && (
                        <span
                          className={cx(
                            badgeStyles(),
                            'border border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200',
                          )}
                        >
                          <Link2 className="h-3 w-3" />
                          Vinculado
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                      {resume.fileName}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {match ? (
                      <span
                        className={`${badgeStyles()} font-bold text-sm px-2.5 py-0.5 ${
                          match.scorePercent >= 80
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                            : match.scorePercent >= 60
                              ? 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                              : 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                        }`}
                      >
                        {match.scorePercent}%
                      </span>
                    ) : (
                      <span
                        className={cx(
                          badgeStyles(),
                          'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                        )}
                      >
                        Não avaliado
                      </span>
                    )}

                    <button
                      className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2')}
                      disabled={isBusy || frozen}
                      onClick={() => handleRecalculateOne(resume)}
                      title={
                        frozen
                          ? 'Vaga congelada com currículo vinculado'
                          : 'Avaliar aderência deste currículo'
                      }
                      type="button"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                      )}
                      Avaliar
                    </button>

                    <Link
                      className={cx(
                        buttonStyles({ variant: 'secondary' }),
                        'text-xs py-1 px-2 no-underline',
                      )}
                      title="Ver histórico de relatórios estruturados"
                      to={`/jobs/${job.id}/resume/${resume.id}/reviews`}
                    >
                      <FileBarChart2 className="h-3.5 w-3.5" />
                      Relatórios
                    </Link>

                    {!frozen ? (
                      <button
                        className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2')}
                        onClick={() => setPendingLinkResume(resume)}
                        title="Vincular este currículo como enviado para esta vaga"
                        type="button"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        Vincular
                      </button>
                    ) : isLinked ? (
                      <button
                        className={cx(
                          buttonStyles({ variant: 'secondary' }),
                          'text-xs py-1 px-2 border-amber-300 text-amber-900 dark:border-amber-700 dark:text-amber-200',
                        )}
                        onClick={() => setUnlinkOpen(true)}
                        type="button"
                      >
                        <Unlink className="h-3.5 w-3.5" />
                        Desvincular
                      </button>
                    ) : null}

                    <button
                      className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1 px-2.5')}
                      onClick={() => navigate(`/jobs/${job.id}/tailor?baseResumeId=${resume.id}`)}
                      type="button"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Gerar Currículo
                    </button>
                  </div>
                </div>

                {match && (
                  <>
                    <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                      <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-100 dark:bg-slate-800/60 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400">Skills: </span>
                        <strong>{match.breakdown.skillsMatch}%</strong>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-100 dark:bg-slate-800/60 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400">Experiência: </span>
                        <strong>{match.breakdown.experienceMatch}%</strong>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-100 dark:bg-slate-800/60 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400">Senioridade: </span>
                        <strong>{match.breakdown.seniorityMatch}%</strong>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-100 dark:bg-slate-800/60 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400">Domínio: </span>
                        <strong>{match.breakdown.domainMatch}%</strong>
                      </div>
                    </div>

                    {match.missingKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400 mr-1">Lacunas:</span>
                        {match.missingKeywords.slice(0, 8).map((kw) => (
                          <span
                            className={cx(
                              badgeStyles(),
                              'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
                            )}
                            key={kw}
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}

                    {match.suggestions.length > 0 && (
                      <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                        {match.suggestions.slice(0, 3).map((s) => (
                          <li key={s.id}>
                            <strong>{s.title}:</strong> {s.rationale}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        busy={linkBusy}
        confirmLabel="Vincular e congelar"
        description={
          pendingLinkResume
            ? `Vincular "${pendingLinkResume.title}" à vaga "${job.title}" (${job.company})?`
            : ''
        }
        onClose={() => setPendingLinkResume(null)}
        onConfirm={handleConfirmLink}
        open={Boolean(pendingLinkResume)}
        title="Vincular currículo e congelar vaga"
        tone="warning"
        warning="Após vincular, a vaga ficará em estado congelado e novas avaliações de aderência serão bloqueadas para evitar desperdício. Se vincular por engano, você poderá desvincular depois."
      />

      <ConfirmDialog
        busy={linkBusy}
        confirmLabel="Desvincular"
        description={`Desvincular o currículo enviado da vaga "${job.title}" (${job.company})?`}
        onClose={() => setUnlinkOpen(false)}
        onConfirm={handleConfirmUnlink}
        open={unlinkOpen}
        title="Desvincular currículo da vaga"
        tone="danger"
        warning="Ao desvincular, a vaga sairá do estado congelado e voltará a permitir avaliações de aderência com IA."
      />
    </div>
  );
}
