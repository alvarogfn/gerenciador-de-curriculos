import { ResumeColumn } from '@/features/dashboard/resume-column/resume-column';
import { useJobs, useMatches, useResumes } from '@/services/storage/hooks';
import { useSettingsStore } from '@/stores/settings-store';

export default function ResumesListRoute() {
  const resumes = useResumes();
  const jobs = useJobs();
  const matches = useMatches();
  const focusedJobId = useSettingsStore((s) => s.focusedJobId);
  const focusedJob = jobs.find((j) => j.id === focusedJobId) ?? jobs[0] ?? null;

  return (
    <div className="page-container flex h-full flex-col overflow-hidden">
      <ResumeColumn focusedJob={focusedJob} matches={matches} resumes={resumes} variant="page" />
    </div>
  );
}
