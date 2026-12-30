import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  Briefcase,
  Check,
  ChevronDown,
  ExternalLink,
  Filter,
  Loader2,
  Lock,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Popover } from '@/components/ui/popover/popover';
import { evaluateResumeJobMatch } from '@/services/opencode/classifier';
import { deleteJob, isJobFrozen, updateJobStatus } from '@/services/storage/job-repository';
import { useSettingsStore } from '@/stores/settings-store';
import {
  APPLICATION_STATUS_META,
  type ApplicationStatus,
  type JobPosting,
  type MatchEvaluation,
  type ResumeDocument,
} from '@/types/domain';

export interface JobColumnProps {
  jobs: JobPosting[];
  matches: MatchEvaluation[];
  resumes: ResumeDocument[];
  variant?: 'column' | 'page';
}

const STATUS_OPTIONS = Object.keys(APPLICATION_STATUS_META) as ApplicationStatus[];

export function JobColumn({ jobs, matches, resumes, variant = 'column' }: JobColumnProps) {
  const isPage = variant === 'page';
  const navigate = useNavigate();
  const focusedJobId = useSettingsStore((s) => s.focusedJobId);
  const setFocusedJobId = useSettingsStore((s) => s.setFocusedJobId);

  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [query, setQuery] = useState('');
  const [analyzingJobId, setAnalyzingJobId] = useState<null | string>(null);
  const [analyzeError, setAnalyzeError] = useState<null | string>(null);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());

  const bestMatchByJob = useMemo(() => {
    const map = new Map<string, MatchEvaluation>();
    for (const m of matches) {
      const prev = map.get(m.jobId);
      if (!prev || m.scorePercent > prev.scorePercent) {
        map.set(m.jobId, m);
      }
    }
    return map;
  }, [matches]);

  const aliveJobs = useMemo(() => jobs.filter((j) => !deletedIds.has(j.id)), [jobs, deletedIds]);

  const statusCounts = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      applied: 0,
      archived: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
      saved: 0,
      tailoring: 0,
    };
    for (const j of aliveJobs) {
      counts[j.status] = (counts[j.status] ?? 0) + 1;
    }
    return counts;
  }, [aliveJobs]);

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return aliveJobs.filter((j) => {
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      if (!q) return true;
      const statusLabel = APPLICATION_STATUS_META[j.status].label.toLowerCase();
      return (
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        (j.location?.toLowerCase().includes(q) ?? false) ||
        statusLabel.includes(q)
      );
    });
  }, [aliveJobs, statusFilter, query]);

  const handleDeleteJob = async (id: string) => {
    setAnalyzeError(null);
    setDeletedIds((prev) => new Set(prev).add(id));
    if (focusedJobId === id) {
      setFocusedJobId(null);
    }
    try {
      await deleteJob(id);
    } catch (err) {
      setDeletedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setAnalyzeError(err instanceof Error ? err.message : 'Erro ao excluir vaga.');
    }
  };

  const handleAnalyzeJob = async (job: JobPosting) => {
    if (isJobFrozen(job)) {
      setAnalyzeError('Esta vaga está congelada com um currículo vinculado.');
      return;
    }
    if (resumes.length === 0) {
      setAnalyzeError('Envie ao menos um currículo na coluna esquerda para analisar a aderência.');
      return;
    }
    setAnalyzeError(null);
    setAnalyzingJobId(job.id);
    setFocusedJobId(job.id);
    try {
      await Promise.all(resumes.map((resume) => evaluateResumeJobMatch(job, resume)));
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'Erro ao classificar currículos para esta vaga.',
      );
    } finally {
      setAnalyzingJobId(null);
    }
  };

  return (
    <section
      aria-label="Vagas"
      className={`flex h-full flex-col bg-surface-page ${isPage ? 'p-4 sm:p-6 gap-4 overflow-auto' : 'overflow-hidden'}`}
    >
      <div
        className={
          isPage
            ? cx(
                cardStyles(),
                'mb-3 w-full md:w-fit md:min-w-[400px] md:max-w-[540px] p-3.5 space-y-2.5 shrink-0',
              )
            : cx(cardStyles(), 'mx-3 mt-3 mb-3 px-4 py-3 space-y-2.5 shrink-0')
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Vagas
            <span className={cx(badgeStyles(), 'ml-2 bg-slate-100 text-slate-700')}>
              {aliveJobs.length}
            </span>
          </h2>
          <button
            className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1 px-2.5')}
            onClick={() => navigate('/jobs/create')}
            type="button"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova Vaga
          </button>
        </div>

        {/* Search + Status filter dropdown (Floating UI Popover) */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              className="input-base pl-8 py-1.5 text-xs"
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, empresa, local ou status…"
              type="search"
              value={query}
            />
          </div>

          <Popover
            className="w-52"
            content={({ close }) => (
              <div aria-label="Filtrar por status" className="flex flex-col gap-0.5">
                <button
                  aria-pressed={statusFilter === 'all'}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-slate-100 cursor-pointer ${
                    statusFilter === 'all'
                      ? 'font-semibold bg-slate-50 text-slate-900'
                      : 'text-slate-700'
                  }`}
                  onClick={() => {
                    setStatusFilter('all');
                    close();
                  }}
                  type="button"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                    Todas
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    {aliveJobs.length}
                    {statusFilter === 'all' && <Check className="h-3.5 w-3.5 text-teal-700" />}
                  </span>
                </button>

                <div className="my-1 border-t border-slate-100" />

                {STATUS_OPTIONS.map((st) => {
                  const meta = APPLICATION_STATUS_META[st];
                  const selected = statusFilter === st;
                  return (
                    <button
                      aria-pressed={selected}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-slate-100 cursor-pointer ${
                        selected ? 'font-semibold bg-slate-50 text-slate-900' : 'text-slate-700'
                      }`}
                      key={st}
                      onClick={() => {
                        setStatusFilter(st);
                        close();
                      }}
                      type="button"
                    >
                      <span className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                      <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        {statusCounts[st]}
                        {selected && <Check className="h-3.5 w-3.5 text-teal-700" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            placement="bottom-end"
            trigger={({ 'aria-controls': controls, 'aria-expanded': expanded, onClick, ref }) => {
              const activeMeta =
                statusFilter === 'all' ? null : APPLICATION_STATUS_META[statusFilter];
              return (
                <button
                  aria-controls={controls}
                  aria-expanded={expanded}
                  aria-label="Filtrar vagas por status"
                  className={`${buttonStyles({ variant: 'secondary' })} shrink-0 text-xs py-1.5 px-2.5 ${
                    activeMeta ? 'border-teal-400 bg-teal-50/70 text-teal-900' : ''
                  }`}
                  onClick={onClick}
                  ref={ref}
                  type="button"
                >
                  {activeMeta ? (
                    <span className={`h-2 w-2 rounded-full ${activeMeta.dotClass}`} />
                  ) : (
                    <Filter className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  <span>{activeMeta ? activeMeta.label : 'Status'}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </button>
              );
            }}
          />
        </div>

        {(statusFilter !== 'all' || query.trim()) && (
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Mostrando <strong>{filteredJobs.length}</strong> de {aliveJobs.length} vaga(s)
            </span>
            <button
              className="text-teal-700 hover:underline cursor-pointer font-medium"
              onClick={() => {
                setStatusFilter('all');
                setQuery('');
              }}
              type="button"
            >
              Limpar filtros
            </button>
          </div>
        )}

        {analyzeError && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
            {analyzeError}
          </p>
        )}
      </div>

      {/* Job cards */}
      <div
        className={
          isPage
            ? filteredJobs.length === 0
              ? 'w-full'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start'
            : 'flex-1 overflow-auto px-3 pb-3 space-y-2.5'
        }
      >
        {filteredJobs.length === 0 ? (
          <div className={cx(cardStyles(), 'p-6 text-center text-sm text-slate-500')}>
            Nenhuma vaga encontrada. Clique em <strong>Nova Vaga</strong> para cadastrar e rodar a
            análise de aderência.
          </div>
        ) : (
          filteredJobs.map((job) => {
            const meta = APPLICATION_STATUS_META[job.status];
            const best = bestMatchByJob.get(job.id);
            const isFocused = focusedJobId === job.id;
            const isAnalyzing = analyzingJobId === job.id;

            return (
              <article
                className={`${cardStyles()} group p-3.5 transition-all hover:border-teal-400 hover:shadow-sm ${
                  isFocused ? 'ring-2 ring-teal-600/25 border-teal-500' : ''
                }`}
                key={job.id}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer"
                    onClick={() => {
                      setFocusedJobId(job.id);
                      navigate(`/jobs/${job.id}`);
                    }}
                    type="button"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <Briefcase className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-teal-800">
                        {job.title}
                      </h3>
                      <p className="truncate text-xs text-slate-600">
                        {job.company}
                        {job.location ? ` · ${job.location}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Popover
                      content={({ close }) => (
                        <div className="flex flex-col gap-0.5">
                          {STATUS_OPTIONS.map((opt) => {
                            const optMeta = APPLICATION_STATUS_META[opt];
                            return (
                              <button
                                className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-slate-100 cursor-pointer ${
                                  job.status === opt
                                    ? 'font-semibold bg-slate-50'
                                    : 'text-slate-700'
                                }`}
                                key={opt}
                                onClick={() => {
                                  void updateJobStatus(job.id, opt);
                                  close();
                                }}
                                type="button"
                              >
                                <span className={`h-2 w-2 rounded-full ${optMeta.dotClass}`} />
                                {optMeta.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      placement="bottom-end"
                      trigger={({
                        'aria-controls': controls,
                        'aria-expanded': expanded,
                        onClick,
                        ref,
                      }) => (
                        <button
                          aria-controls={controls}
                          aria-expanded={expanded}
                          className={`${badgeStyles()} cursor-pointer border ${meta.colorClass}`}
                          onClick={onClick}
                          ref={ref}
                          type="button"
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                          {meta.label}
                          <ChevronDown className="h-3 w-3 opacity-70" />
                        </button>
                      )}
                    />

                    <button
                      aria-label={`Excluir vaga ${job.title}`}
                      className={cx(
                        buttonStyles({ variant: 'ghost' }),
                        'p-1 opacity-60 hover:opacity-100 hover:text-rose-700',
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteJob(job.id);
                      }}
                      type="button"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isJobFrozen(job) && (
                      <span
                        className={cx(
                          badgeStyles(),
                          'border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200',
                        )}
                      >
                        <Lock className="h-3 w-3" />
                        Congelada
                      </span>
                    )}
                    {best && (
                      <span
                        className={cx(
                          badgeStyles(),
                          'bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold',
                        )}
                      >
                        Melhor match: {best.scorePercent}%
                      </span>
                    )}
                    {job.url && (
                      <a
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-teal-700"
                        href={job.url}
                        onClick={(e) => e.stopPropagation()}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Link
                      </a>
                    )}
                  </div>

                  <button
                    className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
                    disabled={isAnalyzing || isJobFrozen(job)}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleAnalyzeJob(job);
                    }}
                    title={
                      isJobFrozen(job)
                        ? 'Vaga congelada com currículo vinculado'
                        : 'Analisar aderência dos currículos'
                    }
                    type="button"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Analisando…
                      </>
                    ) : isJobFrozen(job) ? (
                      <>
                        <Lock className="h-3.5 w-3.5 text-amber-700" />
                        Avaliação pausada
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                        Analisar Currículos
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
