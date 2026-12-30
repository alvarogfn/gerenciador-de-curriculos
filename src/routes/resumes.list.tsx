import { ResumeColumn } from '@/features/dashboard/resume-column/resume-column';
import { useResumes } from '@/services/storage/hooks';

export default function ResumesListRoute() {
  const resumes = useResumes();

  return (
    <div className="page-container flex h-full flex-col overflow-hidden">
      <ResumeColumn resumes={resumes} variant="page" />
    </div>
  );
}
