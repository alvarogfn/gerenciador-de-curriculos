import { ClientOnly } from '@/components/ui/ClientOnly';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

export default function HomeRoute() {
  return (
    <ClientOnly
      fallback={
        <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500">
          Carregando CurriculoTypst…
        </div>
      }
    >
      <DashboardPage />
    </ClientOnly>
  );
}
