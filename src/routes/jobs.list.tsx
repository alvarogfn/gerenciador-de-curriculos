import { JobColumn } from '@/features/dashboard/job-column/job-column';
import { useJobs, useMatches, useResumes } from '@/services/storage/hooks';

export default function JobsListRoute() {
  const jobs = useJobs();
  const resumes = useResumes();
  const matches = useMatches();

  return (
    <div className="page-container h-full">
      <JobColumn jobs={jobs} resumes={resumes} matches={matches} variant="page" />
    </div>
  );
}
