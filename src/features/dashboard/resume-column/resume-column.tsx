import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import { FileCode2, FileText, Plus, Search, Sparkles, Trash2, UploadCloud } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { deleteResume, importResumeFiles } from '@/services/storage/resume-repository';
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

export function ResumeColumn({
  focusedJob,
  matches,
  resumes,
  variant = 'column',
}: ResumeColumnProps) {
  const isPage = variant === 'page';
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<null | string>(null);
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
            r.fileName.toLowerCase().includes(q) ||
            r.tags.some((t) => t.toLowerCase().includes(q)),
        )
      : alive;
    if (!focusedJob) return list;
    return [...list].sort((a, b) => {
      const sa = matchByResumeId.get(a.id)?.scorePercent ?? -1;
      const sb = matchByResumeId.get(b.id)?.scorePercent ?? -1;
      if (sb !== sa) return sb - sa;
      return b.updatedAt - a.updatedAt;
    });
  }, [resumes, deletedIds, query, focusedJob, matchByResumeId]);

  const handleDeleteResume = async (id: string) => {
    setUploadError(null);
    setDeletedIds((prev) => new Set(prev).add(id));
    try {
      await deleteResume(id);
    } catch (err) {
      setDeletedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setUploadError(err instanceof Error ? err.message : 'Erro ao excluir currículo.');
    }
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      await importResumeFiles(Array.from(fileList));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Erro ao importar arquivo(s).');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section
      aria-label="Currículos"
      className={`flex h-full flex-col bg-surface-page ${isPage ? 'p-4 sm:p-6 gap-4 overflow-auto' : 'overflow-hidden'}`}
    >
      <div
        className={
          isPage
            ? cx(
                cardStyles(),
                'w-full md:w-fit md:min-w-[400px] md:max-w-[540px] p-3.5 space-y-2.5 shrink-0',
              )
            : 'border-b border-slate-200 bg-white px-4 py-3 space-y-2.5'
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Currículos
              <span className={cx(badgeStyles(), 'ml-2 bg-slate-100 text-slate-700')}>
                {resumes.filter((r) => !deletedIds.has(r.id)).length}
              </span>
            </h2>
            {focusedJob && (
              <p className="text-[11px] text-teal-700 mt-0.5 truncate max-w-xs">
                Exibindo aderência para: <strong>{focusedJob.title}</strong>
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
              onClick={() => navigate('/resumes/create?mode=draft')}
              type="button"
            >
              <Sparkles className="h-3.5 w-3.5 text-teal-700" />
              Montar de Esboço
            </button>
            <button
              className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1 px-2.5')}
              onClick={() => navigate('/resumes/create')}
              type="button"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            className="input-base pl-8 py-1.5 text-xs"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar currículo por título, arquivo ou tag…"
            type="search"
            value={query}
          />
        </div>

        {/* Multi-upload dropzone */}
        <button
          className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs transition-colors ${
            isDragging
              ? 'border-teal-600 bg-teal-50 text-teal-800'
              : 'border-slate-300 bg-slate-50/70 text-slate-600 hover:border-teal-500 hover:bg-teal-50/40'
          }`}
          onClick={() => fileInputRef.current?.click()}
          onDragLeave={() => setIsDragging(false)}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          type="button"
        >
          <UploadCloud className="h-4 w-4 shrink-0" />
          <span>
            {uploading
              ? 'Extraindo texto dos arquivos…'
              : 'Arraste ou clique para enviar (.typ, .pdf, .docx, .md, .txt)'}
          </span>
          <input
            accept=".typ,.typst,.pdf,.docx,.md,.txt"
            className="hidden"
            multiple
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
            ref={fileInputRef}
            type="file"
          />
        </button>

        {uploadError && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
            {uploadError}
          </p>
        )}
      </div>

      {/* List / Grid */}
      <div
        className={
          isPage
            ? filtered.length === 0
              ? 'w-full'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start'
            : 'flex-1 overflow-auto p-3 space-y-2.5'
        }
      >
        {filtered.length === 0 ? (
          <div className={cx(cardStyles(), 'p-6 text-center text-sm text-slate-500')}>
            Nenhum currículo ainda. Envie arquivos acima ou clique em <strong>Novo</strong> para
            começar.
          </div>
        ) : (
          filtered.map((resume) => {
            const match = matchByResumeId.get(resume.id);
            return (
              <article
                className={cx(
                  cardStyles(),
                  'group p-3.5 transition-all hover:border-teal-400 hover:shadow-sm',
                )}
                key={resume.id}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer"
                    onClick={() => navigate(`/resumes/${resume.id}`)}
                    type="button"
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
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
                      <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-teal-800">
                        {resume.title}
                      </h3>
                      <p className="truncate text-xs text-slate-500 font-mono">{resume.fileName}</p>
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
                        'p-1 opacity-60 hover:opacity-100 hover:text-rose-700',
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

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={cx(
                      badgeStyles(),
                      'bg-slate-100 text-slate-600 uppercase text-[10px]',
                    )}
                  >
                    {resume.sourceFormat}
                  </span>
                  {resume.isDraftOnly && (
                    <span
                      className={cx(
                        badgeStyles(),
                        'bg-amber-50 text-amber-800 border border-amber-200',
                      )}
                    >
                      Esboço
                    </span>
                  )}
                  {!resume.isDraftOnly && (
                    <span
                      className={`${badgeStyles()} ${
                        resume.accessibilityIssuesCount > 0
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {resume.accessibilityIssuesCount > 0
                        ? `${resume.accessibilityIssuesCount} alerta(s) A11y`
                        : 'PDF/UA-1 OK'}
                    </span>
                  )}
                  {resume.targetJobId && (
                    <span
                      className={cx(
                        badgeStyles(),
                        'bg-indigo-50 text-indigo-800 border border-indigo-200',
                      )}
                    >
                      Sob medida
                    </span>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
