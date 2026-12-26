import { useLiveQuery } from 'dexie-react-hooks';
import { ExternalLink, Wand2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { ModalRouteDialog } from '@/components/ui/ModalRouteDialog';
import { db } from '@/db/database';
import { JobMatchRanking } from '@/features/jobs/JobMatchRanking';
import { JobResearchPanel } from '@/features/jobs/JobResearchPanel';
import { updateJobStatus } from '@/services/storage/jobRepository';
import { APPLICATION_STATUS_META, type ApplicationStatus } from '@/types/domain';

export interface JobModalRouteProps {
  asModal?: boolean;
}

const STATUS_OPTIONS = Object.keys(APPLICATION_STATUS_META) as ApplicationStatus[];

export function JobModalRoute({ asModal = true }: JobModalRouteProps) {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const job = useLiveQuery(() => (jobId ? db.jobs.get(jobId) : undefined), [jobId]);
  const resumes = useLiveQuery(() => db.resumes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const matches = useLiveQuery(() => (jobId ? db.matches.where('jobId').equals(jobId).toArray() : []), [jobId]) ?? [];
  const report = useLiveQuery(() => (jobId ? db.researchReports.get(jobId) : undefined), [jobId]);

  const handleClose = () => {
    if (asModal) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  if (!job) {
    return (
      <ModalRouteDialog open={true} onClose={handleClose} title="Vaga não encontrada" size="lg">
        <div className="p-6 text-sm text-slate-600">
          A vaga solicitada não foi encontrada no banco local.
        </div>
      </ModalRouteDialog>
    );
  }

  const bestResume = [...resumes].sort((a, b) => {
    const sa = matches.find((m) => m.resumeId === a.id)?.scorePercent ?? -1;
    const sb = matches.find((m) => m.resumeId === b.id)?.scorePercent ?? -1;
    return sb - sa;
  })[0];

  const headerActions = (
    <div className="flex items-center gap-2">
      <select
        className="input-base py-1 text-xs w-auto"
        aria-label="Status da candidatura"
        value={job.status}
        onChange={(e) => void updateJobStatus(job.id, e.target.value as ApplicationStatus)}
      >
        {STATUS_OPTIONS.map((st) => (
          <option key={st} value={st}>
            {APPLICATION_STATUS_META[st].label}
          </option>
        ))}
      </select>

      <button
        type="button"
        className="btn-primary text-xs py-1 px-3"
        onClick={() =>
          navigate(
            bestResume
              ? `/jobs/${job.id}/tailor?baseResumeId=${bestResume.id}`
              : `/jobs/${job.id}/tailor`,
          )
        }
      >
        <Wand2 className="h-3.5 w-3.5" />
        Gerar Currículo
      </button>
    </div>
  );

  return (
    <ModalRouteDialog
      open={true}
      onClose={handleClose}
      title={`${job.title} — ${job.company}`}
      headerActions={headerActions}
      size="xl"
    >
      <div className="flex-1 overflow-auto p-5 space-y-6 bg-[#F6F5F1]">
        {/* Job summary card */}
        <div className="card-surface p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-600">
              <strong>Empresa:</strong> {job.company}
              {job.location ? ` · ${job.location}` : ''}
            </div>
            {job.url && (
              <a
                href={job.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir anúncio original
              </a>
            )}
          </div>
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 max-h-48 overflow-auto">
            {job.description}
          </p>
        </div>

        {/* Ranking (RF-10) */}
        <JobMatchRanking job={job} resumes={resumes} matches={matches} />

        {/* Research (RF-9) */}
        <JobResearchPanel job={job} report={report} />
      </div>
    </ModalRouteDialog>
  );
}
