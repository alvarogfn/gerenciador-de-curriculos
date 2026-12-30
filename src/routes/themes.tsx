import { ClientOnly } from '@/components/ui/client-only/client-only';
import { ThemesPage } from '@/features/themes/themes-page/themes-page';

export default function ThemesRoute() {
  return (
    <ClientOnly
      fallback={
        <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500 dark:bg-surface-page-dark dark:text-slate-400">
          Carregando temas…
        </div>
      }
    >
      <ThemesPage />
    </ClientOnly>
  );
}
