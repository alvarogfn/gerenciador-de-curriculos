import { AppHeader } from '@/components/layout/app-header/app-header';
import { getLocalAiRuntime, type WebGpuDeviceProbe } from 'libraries/local-ai';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiProvidersSection } from '../api-providers-section/api-providers-section';
import { LocalFolderSection } from '../local-folder-section/local-folder-section';
import { LocalModelSelectorCard } from '../local-model-selector-card/local-model-selector-card';
import { WebgpuDiagnosticsCard } from '../webgpu-diagnostics-card/webgpu-diagnostics-card';

const INITIAL_PROBE: WebGpuDeviceProbe = {
  hardwareTier: 'unavailable',
  shaderF16: false,
  supported: false,
};

export function SettingsPage() {
  const { t } = useTranslation('settings');
  const [probe, setProbe] = useState<WebGpuDeviceProbe>(INITIAL_PROBE);

  useEffect(() => {
    let cancelled = false;
    void getLocalAiRuntime()
      .probeDevice()
      .then((result) => {
        if (!cancelled) {
          setProbe(result);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-surface-page dark:bg-surface-page-dark">
      <AppHeader />
      <main className="page-container flex-1 space-y-5 px-4 py-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t('title')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('pageSubtitle')}</p>
        </header>

        <WebgpuDiagnosticsCard probe={probe} />
        <LocalModelSelectorCard kind="llm" webgpuSupported={probe.supported} />
        <LocalModelSelectorCard kind="classifier" webgpuSupported={probe.supported} />
        <ApiProvidersSection />
        <LocalFolderSection />
      </main>
    </div>
  );
}
