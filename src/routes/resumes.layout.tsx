import { Outlet } from 'react-router';
import { AppHeader } from '@/components/layout/app-header/app-header';
import { ClientOnly } from '@/components/ui/client-only/client-only';

export default function ResumesLayout() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface-page">
      <ClientOnly
        fallback={
          <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500">
            Carregando currículos…
          </div>
        }
      >
        <AppHeader />
        <main className="min-h-0 flex-1 overflow-auto">
          <Outlet />
        </main>
      </ClientOnly>
    </div>
  );
}
