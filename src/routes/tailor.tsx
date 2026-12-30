import { ClientOnly } from '@/components/ui/ClientOnly';
import { TailorWorkspacePage } from './TailorWorkspacePage';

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
