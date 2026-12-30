import { ClientOnly } from '@/components/ui/ClientOnly';
import { JobModalRoute } from './JobModalRoute';

export default function JobPage() {
  return (
    <ClientOnly
      fallback={
        <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500">
          Carregando detalhes da vaga…
        </div>
      }
    >
      <JobModalRoute asModal={false} />
    </ClientOnly>
  );
}
