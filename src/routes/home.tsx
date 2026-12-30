import { ClientOnly } from '@/components/ui/client-only/client-only';
import { DashboardPage } from '@/features/dashboard/dashboard-page/dashboard-page';

export default function HomeRoute() {
  return (
    <ClientOnly
      fallback={
        <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500">
          Carregando Gerenciador de Currículos…
        </div>
      }
    >
      <DashboardPage />
    </ClientOnly>
  );
}
