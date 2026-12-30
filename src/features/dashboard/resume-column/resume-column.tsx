import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import { FileCode2, FileText, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { deleteResume } from '@/services/storage/resume-repository';
import type { JobPosting, MatchEvaluation, ResumeDocument } from '@/types/domain';

export interface ResumeColumnProps {
  focusedJob: JobPosting | null;
  matches: MatchEvaluation[];
  resumes: ResumeDocument[];
  variant?: 'column' | 'page';
}

function getScoreBadgeClass(score: number): string {
  if (score >= 80) return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
  if (score >= 60) return 'bg-amber-50 text-amber-800 border border-amber-200';
  return 'bg-rose-50 text-rose-800 border border-rose-200';
}

function formatResumeSlug(fileName: string): string {
  return fileName.replace(/\.(typ|typst)$/i, '');
}

export function ResumeColumn({
  focusedJob,
  matches,
  resumes,
  variant = 'column',
}: ResumeColumnProps) {
  const isPage = variant === 'page';
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [deleteError, setDeleteError] = useState<null | string>(null);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());

  const matchByResumeId = useMemo(() => {
    const map = new Map<string, MatchEvaluation>();
    if (!focusedJob) return map;
    for (const m of matches) {
      if (m.jobId === focusedJob.id) {
        map.set(m.resumeId, m);
      }
    }
    return map;
  }, [matches, focusedJob]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const alive = resumes.filter((r) => !deletedIds.has(r.id));
    const list = q
      ? alive.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            formatResumeSlug(r.fileName).toLowerCase().includes(q) ||
            r.tags.some((t) => t.toLowerCase().includes(q)),
        )
      : alive;
    if (!focusedJob) return list;
    return list.toSorted((a, b) => {
      const sa = matchByResumeId.get(a.id)?.scorePercent ?? -1;
      const sb = matchByResumeId.get(b.id)?.scorePercent ?? -1;
      if (sb !== sa) return sb - sa;
      return b.updatedAt - a.updatedAt;
    });
  }, [resumes, deletedIds, query, focusedJob, matchByResumeId]);

  const handleDeleteResume = async (id: string) => {
    setDeleteError(null);
    setDeletedIds((prev) => new Set(prev).add(id));
    try {
      await deleteResume(id);
    } catch (err) {
      setDeletedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setDeleteError(err instanceof Error ? err.message : 'Erro ao excluir currículo.');
    }
  };

  return (
    <section
      aria-label="Currículos"
      className={`flex h-full flex-col bg-surface-page dark:bg-surface-page-dark ${isPage ? 'gap-4 overflow-auto p-4 sm:p-6' : 'gap-3 overflow-hidden p-4'}`}
    >
      {/* Controls outside card */}
      <div className="shrink-0 space-y-2.5">
        {/* Actions: stretch between 200px and 500px, side by side when space allows */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            className={cx(
              buttonStyles({ variant: 'secondary' }),
              'flex-1 min-w-[200px] max-w-[500px] justify-center px-2.5 py-1.5 text-xs',
            )}
            onClick={() => navigate('/resumes/create?mode=draft')}
            type="button"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
            Gerar com IA
          </button>
          <button
            className={cx(
              buttonStyles({ variant: 'primary' }),
              'flex-1 min-w-[200px] max-w-[500px] justify-center px-2.5 py-1.5 text-xs',
            )}
            onClick={() => navigate('/resumes/create')}
            type="button"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo
          </button>
        </div>

        {/* Search outside card, right below buttons */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            className="input-base py-1.5 pl-8 text-xs"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar currículo por título, nome ou tag…"
            type="search"
            value={query}
          />
        </div>

        {/* Subtitle card below search bar */}
        <div className={cx(cardStyles(), 'px-3.5 py-2.5')}>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Currículos
            <span
              className={cx(
                badgeStyles(),
                'ml-2 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {resumes.filter((r) => !deletedIds.has(r.id)).length}
            </span>
          </h2>
          {focusedJob && (
            <p className="mt-0.5 truncate text-[11px] text-teal-700 dark:text-teal-300">
              Exibindo aderência para: <strong>{focusedJob.title}</strong>
            </p>
          )}
        </div>

        {deleteError && (
          <p className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
            {deleteError}
          </p>
        )}
      </div>

      {/* List / Grid */}
      <div
        className={
          isPage
            ? filtered.length === 0
              ? 'w-full'
              : 'grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-3'
            : 'flex-1 space-y-2.5 overflow-auto pr-0.5'
        }
      >
        {filtered.length === 0 ? (
          <div className={cx(cardStyles(), 'p-6 text-center text-sm text-slate-500')}>
            Nenhum currículo ainda. Clique em <strong>Novo</strong> para começar.
          </div>
        ) : (
          filtered.map((resume) => {
            const match = matchByResumeId.get(resume.id);
            const displaySlug = formatResumeSlug(resume.fileName);
            return (
              <article
                className={cx(
                  cardStyles(),
                  'group p-3.5 transition-all hover:border-teal-400 hover:shadow-sm',
                )}
                key={resume.id}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                    onClick={() => navigate(`/resumes/${resume.id}`)}
                    type="button"
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        resume.isDraftOnly
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-teal-50 text-teal-700'
                      }`}
                    >
                      {resume.isDraftOnly ? (
                        <FileText className="h-4 w-4" />
                      ) : (
                        <FileCode2 className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-teal-800 dark:text-slate-100 dark:group-hover:text-teal-300">
                        {resume.title}
                      </h3>
                      <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                        {displaySlug}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {match && (
                      <span
                        className={`${badgeStyles()} font-semibold ${getScoreBadgeClass(match.scorePercent)}`}
                        title={`Aderência calculada para ${focusedJob?.title}`}
                      >
                        {match.scorePercent}% match
                      </span>
                    )}
                    <button
                      aria-label={`Excluir ${resume.title}`}
                      className={cx(
                        buttonStyles({ variant: 'ghost' }),
                        'p-1 opacity-60 hover:text-rose-700 hover:opacity-100',
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteResume(resume.id);
                      }}
                      type="button"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {(resume.isDraftOnly || resume.targetJobId) && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {resume.isDraftOnly && (
                      <span
                        className={cx(
                          badgeStyles(),
                          'border border-amber-200 bg-amber-50 text-amber-800',
                        )}
                      >
                        Esboço
                      </span>
                    )}
                    {resume.targetJobId && (
                      <span
                        className={cx(
                          badgeStyles(),
                          'border border-indigo-200 bg-indigo-50 text-indigo-800',
                        )}
                      >
                        Sob medida
                      </span>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
