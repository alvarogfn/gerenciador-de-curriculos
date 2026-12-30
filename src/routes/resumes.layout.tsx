import { Outlet } from 'react-router';
import { AppHeader } from '@/components/layout/AppHeader';
import { ClientOnly } from '@/components/ui/ClientOnly';

export default function ResumesLayout() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F6F5F1]">
      <ClientOnly
        fallback={
          <div className="flex h-screen items-center justify-center bg-[#F6F5F1] text-sm text-slate-500">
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
