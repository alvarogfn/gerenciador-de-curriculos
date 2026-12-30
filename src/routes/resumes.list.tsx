import { ResumeColumn } from '@/features/dashboard/resume-column/resume-column';
import { MasterResumeCard } from '@/features/resumes/master-resume-card/master-resume-card';
import { ThemesCard } from '@/features/resumes/themes-card/themes-card';
import { useResumes } from '@/services/storage/hooks';

export default function ResumesListRoute() {
  const resumes = useResumes();

  return (
    <div className="page-container flex h-full flex-col overflow-hidden">
      <div className="grid grid-cols-1 gap-3 px-3 pt-3 md:grid-cols-2">
        <MasterResumeCard />
        <ThemesCard />
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <ResumeColumn resumes={resumes} variant="page" />
      </div>
    </div>
  );
}
