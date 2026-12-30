import { ClientOnly } from '@/components/ui/client-only/client-only';
import { TailorWorkspacePage } from '../features/tailor/tailor-workspace/tailor-workspace';

export default function TailorPage() {
  return (
    <ClientOnly
      fallback={
        <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500">
          Carregando estúdio sob medida…
        </div>
      }
    >
      <TailorWorkspacePage />
    </ClientOnly>
  );
}
