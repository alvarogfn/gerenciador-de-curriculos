import { AppHeader } from '@/components/layout/app-header/app-header';
import { getLocalAiRuntime, type WebGpuDeviceProbe } from 'libraries/local-ai';
import { Settings } from 'lucide-react';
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
    const runtime = getLocalAiRuntime();
    void runtime.refreshCachedModels();
    void runtime.probeDevice().then((result) => {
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
        <header className="flex items-center gap-3.5 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800/80 dark:bg-teal-950/60 dark:text-teal-300">
            <Settings className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {t('title')}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">{t('pageSubtitle')}</p>
          </div>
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
