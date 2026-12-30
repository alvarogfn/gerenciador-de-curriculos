import { FileBarChart2, Loader2, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { evaluateResumeJobMatch } from '@/services/opencode/classifier';
import type { JobPosting, MatchEvaluation, ResumeDocument } from '@/types/domain';

export interface JobMatchRankingProps {
  job: JobPosting;
  resumes: ResumeDocument[];
  matches: MatchEvaluation[];
}

export function JobMatchRanking({ job, resumes, matches }: JobMatchRankingProps) {
  const navigate = useNavigate();
  const [runningId, setRunningId] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchMap = new Map(matches.filter((m) => m.jobId === job.id).map((m) => [m.resumeId, m]));

  const ranked = [...resumes].sort((a, b) => {
    const sa = matchMap.get(a.id)?.scorePercent ?? -1;
    const sb = matchMap.get(b.id)?.scorePercent ?? -1;
    return sb - sa;
  });

  const handleRecalculateAll = async () => {
    if (resumes.length === 0) return;
    setError(null);
    setRunningAll(true);
    try {
      for (const r of resumes) {
        await evaluateResumeJobMatch(job, r, { forceRefresh: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao recalcular aderência.');
    } finally {
      setRunningAll(false);
    }
  };

  const handleRecalculateOne = async (resume: ResumeDocument) => {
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">
          Ranking de Aderência (%)
        </h2>
        <button
          type="button"
          className="btn-secondary text-xs py-1 px-2.5"
          onClick={handleRecalculateAll}
          disabled={runningAll || resumes.length === 0}
        >
          {runningAll ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Recalcular Todos
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {error}
        </p>
      )}

      {ranked.length === 0 ? (
        <div className="card-surface p-4 text-xs text-slate-500">
          Nenhum currículo cadastrado ainda.
        </div>
      ) : (
        <div className="space-y-2.5">
          {ranked.map((resume) => {
            const match = matchMap.get(resume.id);
            const isBusy = runningId === resume.id;

            return (
              <div key={resume.id} className="card-surface p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {resume.title}
                    </div>
                    <div className="text-xs text-slate-500 font-mono truncate">
                      {resume.fileName}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {match ? (
                      <span
                        className={`badge-base font-bold text-sm px-2.5 py-0.5 ${
                          match.scorePercent >= 80
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : match.scorePercent >= 60
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {match.scorePercent}%
                      </span>
                    ) : (
                      <span className="badge-base bg-slate-100 text-slate-600">
                        Não avaliado
                      </span>
                    )}

                    <button
                      type="button"
                      className="btn-secondary text-xs py-1 px-2"
                      onClick={() => handleRecalculateOne(resume)}
                      disabled={isBusy}
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                      )}
                      Avaliar
                    </button>

                    <Link
                      to={`/jobs/${job.id}/resume/${resume.id}/reviews`}
                      className="btn-secondary text-xs py-1 px-2 no-underline"
                      title="Ver histórico de relatórios estruturados"
                    >
                      <FileBarChart2 className="h-3.5 w-3.5" />
                      Relatórios
                    </Link>

                    <button
                      type="button"
                      className="btn-primary text-xs py-1 px-2.5"
                      onClick={() =>
                        navigate(`/jobs/${job.id}/tailor?baseResumeId=${resume.id}`)
                      }
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Gerar Currículo
                    </button>
                  </div>
                </div>

                {match && (
                  <>
                    <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                      <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-100">
                        <span className="text-slate-500">Skills: </span>
                        <strong>{match.breakdown.skillsMatch}%</strong>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-100">
                        <span className="text-slate-500">Experiência: </span>
                        <strong>{match.breakdown.experienceMatch}%</strong>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-100">
                        <span className="text-slate-500">Senioridade: </span>
                        <strong>{match.breakdown.seniorityMatch}%</strong>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2 py-1 border border-slate-100">
                        <span className="text-slate-500">Domínio: </span>
                        <strong>{match.breakdown.domainMatch}%</strong>
                      </div>
                    </div>

                    {match.missingKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 text-[11px]">
                        <span className="text-slate-500 mr-1">Lacunas:</span>
                        {match.missingKeywords.slice(0, 8).map((kw) => (
                          <span
                            key={kw}
                            className="badge-base bg-rose-50 text-rose-800 border border-rose-200"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}

                    {match.suggestions.length > 0 && (
                      <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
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
    </div>
  );
}
