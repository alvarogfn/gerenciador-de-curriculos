import {
  Briefcase,
  ChevronDown,
  ExternalLink,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Popover } from '@/components/ui/Popover';
import { evaluateResumeJobMatch } from '@/services/opencode/classifier';
import { createJob, deleteJob, updateJobStatus } from '@/services/storage/jobRepository';
import { useSettingsStore } from '@/stores/settingsStore';
import {
  APPLICATION_STATUS_META,
  type ApplicationStatus,
  type JobPosting,
  type MatchEvaluation,
  type ResumeDocument,
} from '@/types/domain';

export interface JobColumnProps {
  jobs: JobPosting[];
  resumes: ResumeDocument[];
  matches: MatchEvaluation[];
}

const STATUS_OPTIONS = Object.keys(APPLICATION_STATUS_META) as ApplicationStatus[];

export function JobColumn({ jobs, resumes, matches }: JobColumnProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const focusedJobId = useSettingsStore((s) => s.focusedJobId);
  const setFocusedJobId = useSettingsStore((s) => s.setFocusedJobId);

  const [showForm, setShowForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [analyzingJobId, setAnalyzingJobId] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Form state (RF-2)
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [locationText, setLocationText] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('saved');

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

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => statusFilter === 'all' || j.status === statusFilter);
  }, [jobs, statusFilter]);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !description.trim()) return;
    const created = await createJob({
      title,
      company,
      location: locationText,
      url,
      description,
      status,
    });
    setFocusedJobId(created.id);
    setTitle('');
    setCompany('');
    setLocationText('');
    setUrl('');
    setDescription('');
    setStatus('saved');
    setShowForm(false);
  };

  const handleAnalyzeJob = async (job: JobPosting) => {
    if (resumes.length === 0) {
      setAnalyzeError('Envie ao menos um currículo na coluna esquerda para analisar a aderência.');
      return;
    }
    setAnalyzeError(null);
    setAnalyzingJobId(job.id);
    setFocusedJobId(job.id);
    try {
      for (const resume of resumes) {
        await evaluateResumeJobMatch(job, resume);
      }
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'Erro ao classificar currículos para esta vaga.',
      );
    } finally {
      setAnalyzingJobId(null);
    }
  };

  return (
    <section className="flex h-full flex-col bg-[#F6F5F1] overflow-hidden" aria-label="Vagas">
      <div className="border-b border-slate-200 bg-white px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Vagas
            <span className="ml-2 badge-base bg-slate-100 text-slate-700">{jobs.length}</span>
          </h2>
          <button
            type="button"
            className="btn-primary text-xs py-1 px-2.5"
            onClick={() => setShowForm((v) => !v)}
          >
            <Plus className="h-3.5 w-3.5" />
            {showForm ? 'Fechar formulário' : 'Nova Vaga'}
          </button>
        </div>

        {/* Status filter pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`badge-base cursor-pointer border ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Todas
          </button>
          {STATUS_OPTIONS.map((st) => {
            const meta = APPLICATION_STATUS_META[st];
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`badge-base cursor-pointer border ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>

        {showForm && (
          <form onSubmit={handleCreateJob} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                className="input-base text-xs py-1.5"
                placeholder="Título da vaga (ex: Engenheiro Front-end Sênior)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <input
                type="text"
                required
                className="input-base text-xs py-1.5"
                placeholder="Empresa"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                className="input-base text-xs py-1.5"
                placeholder="Localização / Remoto"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
              />
              <input
                type="url"
                className="input-base text-xs py-1.5"
                placeholder="Link da vaga (https://...)"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <select
                className="input-base text-xs py-1.5"
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {APPLICATION_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              required
              rows={3}
              className="input-base text-xs"
              placeholder="Cole a descrição completa da vaga e requisitos…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn-secondary text-xs py-1 px-2.5"
                onClick={() => setShowForm(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary text-xs py-1 px-3">
                Salvar Vaga
              </button>
            </div>
          </form>
        )}

        {analyzeError && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
            {analyzeError}
          </p>
        )}
      </div>

      {/* Job cards */}
      <div className="flex-1 overflow-auto p-3 space-y-2.5">
        {filteredJobs.length === 0 ? (
          <div className="card-surface p-6 text-center text-sm text-slate-500">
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
                key={job.id}
                onClick={() => {
                  setFocusedJobId(job.id);
                  navigate(`/jobs/${job.id}`, { state: { backgroundLocation: location } });
                }}
                className={`card-surface group cursor-pointer p-3.5 transition-all hover:border-teal-400 hover:shadow-sm ${
                  isFocused ? 'ring-2 ring-teal-600/25 border-teal-500' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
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
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <Popover
                      placement="bottom-end"
                      trigger={({ ref, onClick, 'aria-expanded': expanded, 'aria-controls': controls }) => (
                        <button
                          ref={ref}
                          type="button"
                          onClick={onClick}
                          aria-expanded={expanded}
                          aria-controls={controls}
                          className={`badge-base cursor-pointer border ${meta.colorClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                          {meta.label}
                          <ChevronDown className="h-3 w-3 opacity-70" />
                        </button>
                      )}
                      content={({ close }) => (
                        <div className="flex flex-col gap-0.5">
                          {STATUS_OPTIONS.map((opt) => {
                            const optMeta = APPLICATION_STATUS_META[opt];
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  void updateJobStatus(job.id, opt);
                                  close();
                                }}
                                className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-slate-100 cursor-pointer ${
                                  job.status === opt ? 'font-semibold bg-slate-50' : 'text-slate-700'
                                }`}
                              >
                                <span className={`h-2 w-2 rounded-full ${optMeta.dotClass}`} />
                                {optMeta.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    />

                    <button
                      type="button"
                      className="btn-ghost p-1 opacity-60 hover:opacity-100 hover:text-rose-700"
                      aria-label={`Excluir vaga ${job.title}`}
                      onClick={() => void deleteJob(job.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {best && (
                      <span className="badge-base bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                        Melhor match: {best.scorePercent}%
                      </span>
                    )}
                    {job.url && (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-teal-700"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Link
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleAnalyzeJob(job);
                    }}
                    disabled={isAnalyzing}
                    className="btn-secondary text-xs py-1 px-2.5"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Analisando…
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
