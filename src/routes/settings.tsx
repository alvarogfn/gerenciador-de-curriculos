import { ClientOnly } from '@/components/ui/client-only/client-only';
import { SettingsPage } from '@/features/settings/settings-page/settings-page';

function SettingsFallback() {
  return (
    <div className="flex h-screen items-center justify-center bg-surface-page text-sm text-slate-500 dark:bg-surface-page-dark dark:text-slate-400">
      Carregando configurações…
    </div>
  );
}

export default function SettingsRoute() {
  return (
    <ClientOnly fallback={<SettingsFallback />}>
      <SettingsPage />
    </ClientOnly>
  );
}
