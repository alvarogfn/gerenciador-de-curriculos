import { ResumeColumn } from '@/features/dashboard/resume-column/resume-column';
import { MasterResumeCard } from '@/features/resumes/master-resume-card/master-resume-card';
import { useResumes } from '@/services/storage/hooks';

export default function ResumesListRoute() {
  const resumes = useResumes();

  return (
    <div className="page-container flex h-full flex-col overflow-hidden">
      <div className="px-3 pt-3">
        <MasterResumeCard />
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <ResumeColumn resumes={resumes} variant="page" />
      </div>
    </div>
  );
}
