import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { MarkdownContent } from '@/components/ui/markdown-content/markdown-content';
import { cx } from 'cva';
import { ArrowLeft, ExternalLink, Wand2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { JobMatchRanking } from '@/features/jobs/job-match-ranking/job-match-ranking';
import { JobResearchPanel } from '@/features/jobs/job-research-panel/job-research-panel';
import { useJob, useMatchesByJob, useResearchReport, useResumes } from '@/services/storage/hooks';
import { updateJobStatus } from '@/services/storage/job-repository';
import { APPLICATION_STATUS_META, type ApplicationStatus } from '@/types/domain';

export interface JobModalRouteProps {
  asModal?: boolean;
}

const STATUS_OPTIONS = Object.keys(APPLICATION_STATUS_META) as ApplicationStatus[];

export function JobModalRoute(_props: JobModalRouteProps) {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const job = useJob(jobId);
  const resumes = useResumes();
  const matches = useMatchesByJob(jobId);
  const report = useResearchReport(jobId);

  if (!job) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className={cx(cardStyles(), 'p-6 text-center space-y-3')}>
          <h1 className="text-base font-semibold text-slate-900">Vaga não encontrada</h1>
          <p className="text-sm text-slate-600">A vaga solicitada não foi encontrada.</p>
          <Link
            className={cx(buttonStyles({ variant: 'primary' }), 'inline-flex no-underline')}
            to="/jobs"
          >
            Voltar para Vagas
          </Link>
        </div>
      </div>
    );
  }

  const bestResume = [...resumes].sort((a, b) => {
    const sa = matches.find((m) => m.resumeId === a.id)?.scorePercent ?? -1;
    const sb = matches.find((m) => m.resumeId === b.id)?.scorePercent ?? -1;
    return sb - sa;
  })[0];

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Link
            aria-label="Voltar para vagas"
            className={cx(buttonStyles({ variant: 'ghost' }), 'p-1.5 mt-0.5 shrink-0')}
            to="/jobs"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-slate-900">{job.title}</h1>
            <p className="text-xs text-slate-600">
              <strong>{job.company}</strong>
              {job.location ? ` · ${job.location}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Status da candidatura"
            className="input-base py-1.5 text-xs w-auto"
            onChange={(e) => void updateJobStatus(job.id, e.target.value as ApplicationStatus)}
            value={job.status}
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {APPLICATION_STATUS_META[st].label}
              </option>
            ))}
          </select>

          <button
            className={cx(buttonStyles({ variant: 'primary' }), 'text-xs py-1.5 px-3')}
            onClick={() =>
              navigate(
                bestResume
                  ? `/jobs/${job.id}/tailor?baseResumeId=${bestResume.id}`
                  : `/jobs/${job.id}/tailor`,
              )
            }
            type="button"
          >
            <Wand2 className="h-3.5 w-3.5" />
            Gerar Currículo
          </button>
        </div>
      </div>

      {/* Job summary card */}
      <div className={cx(cardStyles(), 'p-4 sm:p-5 space-y-3')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Descrição da Vaga
          </h2>
          {job.url && (
            <a
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
              href={job.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir anúncio original
            </a>
          )}
        </div>
        <MarkdownContent content={job.description} />
      </div>

      {/* Ranking */}
      <JobMatchRanking job={job} matches={matches} resumes={resumes} />

      {/* Research */}
      <JobResearchPanel job={job} report={report} />
    </div>
  );
}
