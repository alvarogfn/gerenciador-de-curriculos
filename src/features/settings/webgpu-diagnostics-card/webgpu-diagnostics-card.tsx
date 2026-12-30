import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import {
  estimateCombinedVramMb,
  SAFE_COMBINED_VRAM_MB,
  type WebGpuDeviceProbe,
} from 'libraries/local-ai';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@/stores/settings-store';
import { switchButtonStyles, switchThumbStyles } from '../local-model-selector-card/styles';
import { diagnosticsBadgeStyles } from './styles';

export interface WebgpuDiagnosticsCardProps {
  readonly probe: WebGpuDeviceProbe;
}

function formatBytesToGb(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function WebgpuDiagnosticsCard({ probe }: WebgpuDiagnosticsCardProps) {
  const { t } = useTranslation('settings');
  const ai = useSettingsStore((s) => s.ai);
  const [persisted, setPersisted] = useState(false);
  const [persistMsg, setPersistMsg] = useState<null | string>(null);

  useEffect(() => {
    let active = true;
    void navigator.storage
      ?.persisted?.()
      .then((value) => {
        if (active) setPersisted(Boolean(value));
      })
      .catch(() => {
        // ignore storage API errors
      });
    return () => {
      active = false;
    };
  }, []);

  const combinedVramMb = estimateCombinedVramMb(
    ai.local.enableLocalLlm,
    ai.local.llmModelId,
    ai.local.enableLocalClassifier,
    ai.local.classifierModelId,
  );
  const exceedsSafeVram = combinedVramMb > SAFE_COMBINED_VRAM_MB;

  const handleTogglePersist = async () => {
    if (persisted) return;
    try {
      const granted = Boolean(await navigator.storage?.persist?.());
      setPersisted(granted);
      setPersistMsg(
        granted
          ? t('diagnostics.persistentStorageGranted')
          : t('diagnostics.persistentStorageDenied'),
      );
    } catch {
      setPersistMsg(t('diagnostics.persistentStorageDenied'));
    }
  };

  return (
    <section className={cx(cardStyles(), 'p-5 space-y-4')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="i-material-symbols-memory h-5 w-5 text-teal-600" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t('diagnostics.title')}
          </h2>
        </div>
        <span className={diagnosticsBadgeStyles({ tone: probe.supported ? 'ok' : 'danger' })}>
          {probe.supported ? t('diagnostics.webgpuAvailable') : t('diagnostics.webgpuUnavailable')}
        </span>
      </div>

      {!probe.supported && (
        <div
          className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
          role="alert"
        >
          {t('diagnostics.unavailableBanner')}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-700">
          <dt className="text-slate-500 dark:text-slate-400">{t('diagnostics.tier')}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
            {t(`diagnostics.tiers.${probe.hardwareTier}`)}
          </dd>
        </div>
        <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-700">
          <dt className="text-slate-500 dark:text-slate-400">{t('diagnostics.shaderF16')}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
            {probe.shaderF16 ? 'Sim' : 'Não'}
          </dd>
        </div>
        <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-700">
          <dt className="text-slate-500 dark:text-slate-400">{t('diagnostics.maxBuffer')}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
            {formatBytesToGb(probe.maxBufferSizeBytes)}
          </dd>
        </div>
        <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-700">
          <dt className="text-slate-500 dark:text-slate-400">{t('diagnostics.storageQuota')}</dt>
          <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
            {formatBytesToGb(probe.storageQuotaBytes)}
          </dd>
        </div>
      </dl>

      {combinedVramMb > 0 && (
        <div
          className={
            exceedsSafeVram
              ? 'rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
              : 'text-xs text-slate-600 dark:text-slate-300'
          }
        >
          {exceedsSafeVram
            ? t('diagnostics.mutualEvictionWarning', { size: combinedVramMb })
            : `${t('diagnostics.vramEstimate')}: ${combinedVramMb} MB`}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-800 dark:text-slate-200">
          <button
            aria-checked={persisted}
            aria-label={t('diagnostics.persistentStorageBtn')}
            className={switchButtonStyles({ checked: persisted })}
            disabled={persisted}
            onClick={() => void handleTogglePersist()}
            role="switch"
            type="button"
          >
            <span className={switchThumbStyles({ checked: persisted })} />
          </button>
          <span>{t('diagnostics.persistentStorageBtn')}</span>
        </label>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {persistMsg ?? (persisted ? t('diagnostics.persistentStorageGranted') : null)}
        </span>
      </div>
    </section>
  );
}
