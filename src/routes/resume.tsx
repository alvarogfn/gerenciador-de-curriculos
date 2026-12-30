import { ClientOnly } from '@/components/ui/client-only/client-only';
import { ResumeModalRoute } from '../features/resumes/resume-detail/resume-detail';

export default function ResumePage() {
  return (
    <ClientOnly
      fallback={
        <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500">
          Carregando editor de currículo…
        </div>
      }
    >
      <ResumeModalRoute asModal={false} />
    </ClientOnly>
  );
}
