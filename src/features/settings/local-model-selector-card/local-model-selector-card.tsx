import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import { API_PROVIDERS, type ApiProvider } from 'libraries/ai-gateway';
import {
  getLocalModelById,
  LOCAL_CLASSIFIER_CATALOG,
  LOCAL_LLM_CATALOG,
  useLocalModelDownload,
  type LocalDownloadStatus,
  type LocalModelEntry,
  type LocalModelKind,
} from 'libraries/local-ai';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@/stores/settings-store';
import { diagnosticsBadgeStyles } from '../webgpu-diagnostics-card/styles';
import { modeBlockStyles, switchButtonStyles, switchThumbStyles } from './styles';

export interface LocalModelSelectorCardProps {
  readonly kind: LocalModelKind;
  readonly webgpuSupported: boolean;
}

const MATRYOSHKA_OPTIONS = [128, 256, 512, 768] as const;

function badgeToneForStatus(status: LocalDownloadStatus): 'danger' | 'neutral' | 'ok' | 'warn' {
  if (status === 'ready') return 'ok';
  if (status === 'cached' || status === 'downloading' || status === 'initializing') return 'warn';
  if (status === 'error') return 'danger';
  return 'neutral';
}

export function LocalModelSelectorCard({ kind, webgpuSupported }: LocalModelSelectorCardProps) {
  const { t } = useTranslation('settings');
  const ai = useSettingsStore((s) => s.ai);
  const setEnableLocalLlm = useSettingsStore((s) => s.setEnableLocalLlm);
  const setEnableLocalClassifier = useSettingsStore((s) => s.setEnableLocalClassifier);
  const setLocalLlmModel = useSettingsStore((s) => s.setLocalLlmModel);
  const setLocalClassifierModel = useSettingsStore((s) => s.setLocalClassifierModel);
  const setMatryoshkaDim = useSettingsStore((s) => s.setMatryoshkaDim);
  const setApiLlmProvider = useSettingsStore((s) => s.setApiLlmProvider);
  const setApiLlmModel = useSettingsStore((s) => s.setApiLlmModel);
  const setApiClassifierProvider = useSettingsStore((s) => s.setApiClassifierProvider);
  const setApiClassifierModel = useSettingsStore((s) => s.setApiClassifierModel);

  const download = useLocalModelDownload(kind);
  const isLlm = kind === 'llm';
  const catalog = isLlm ? LOCAL_LLM_CATALOG : LOCAL_CLASSIFIER_CATALOG;
  const localEnabled = isLlm ? ai.local.enableLocalLlm : ai.local.enableLocalClassifier;
  const selectedLocalModelId = isLlm ? ai.local.llmModelId : ai.local.classifierModelId;
  const selectedEntry = getLocalModelById(kind, selectedLocalModelId);

  const apiProvider = isLlm ? ai.api.llmProvider : ai.api.classifierProvider;
  const apiModelId = isLlm ? ai.api.llmModelId : ai.api.classifierModelId;

  const cachedSet = new Set(download.state.cachedModelIds);
  const isSelectedLoaded = download.state.loadedModelId === selectedLocalModelId;
  const isSelectedCached = cachedSet.has(selectedLocalModelId);
  const isSelectedBusy =
    download.state.modelId === selectedLocalModelId &&
    (download.status === 'downloading' || download.status === 'initializing');

  let effectiveStatus: LocalDownloadStatus = 'idle';
  if (isSelectedBusy) {
    effectiveStatus = download.status;
  } else if (isSelectedLoaded) {
    effectiveStatus = 'ready';
  } else if (download.state.modelId === selectedLocalModelId && download.status === 'error') {
    effectiveStatus = 'error';
  } else if (download.state.modelId === selectedLocalModelId && download.status === 'cancelled') {
    effectiveStatus = 'cancelled';
  } else if (isSelectedCached) {
    effectiveStatus = 'cached';
  }

  const formatOptionLabel = (model: LocalModelEntry): string => {
    if (download.state.loadedModelId === model.id) {
      return `● [${t('download.optionTags.inUse')}] ${model.displayName}`;
    }
    if (cachedSet.has(model.id)) {
      return `✓ [${t('download.optionTags.cached')}] ${model.displayName}`;
    }
    return model.displayName;
  };

  const grouped = {
    balanced: catalog.filter((m) => m.tier === 'balanced'),
    heavy: catalog.filter((m) => m.tier === 'heavy'),
    light: catalog.filter((m) => m.tier === 'light'),
  };

  const handleToggle = () => {
    if (!webgpuSupported && !localEnabled) return;
    if (isLlm) {
      setEnableLocalLlm(!localEnabled);
    } else {
      setEnableLocalClassifier(!localEnabled);
    }
  };

  const handleSelectLocalModel = (value: string) => {
    if (isLlm) {
      setLocalLlmModel(value);
    } else {
      setLocalClassifierModel(value);
    }
  };

  const handleApiProviderChange = (value: ApiProvider) => {
    if (isLlm) {
      setApiLlmProvider(value);
    } else {
      setApiClassifierProvider(value);
    }
  };

  const handleApiModelChange = (value: string) => {
    if (isLlm) {
      setApiLlmModel(value);
    } else {
      setApiClassifierModel(value);
    }
  };

  const switcherLabel = isLlm
    ? t('llmSection.localSwitcher')
    : t('classifierSection.localSwitcher');
  const title = isLlm ? t('llmSection.title') : t('classifierSection.title');

  return (
    <section className={cx(cardStyles(), 'p-5 space-y-4')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={
              isLlm
                ? 'i-material-symbols-auto-awesome h-5 w-5 text-teal-600'
                : 'i-material-symbols-category h-5 w-5 text-teal-600'
            }
          />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
          <span>{switcherLabel}</span>
          <button
            aria-checked={localEnabled}
            aria-label={switcherLabel}
            className={switchButtonStyles({ checked: localEnabled })}
            disabled={!webgpuSupported && !localEnabled}
            onClick={handleToggle}
            role="switch"
            type="button"
          >
            <span className={switchThumbStyles({ checked: localEnabled })} />
          </button>
        </label>
      </div>

      {localEnabled && isLlm && (
        <div
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
          role="note"
        >
          {t('llmSection.researchDisabledWarning')}
        </div>
      )}

      {localEnabled && (
        <div className="space-y-3 rounded-lg border border-teal-200 bg-teal-50/40 p-3.5 dark:border-teal-800 dark:bg-teal-950/20">
          <div>
            <label
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              htmlFor={`local-model-${kind}`}
            >
              {isLlm ? t('llmSection.modelSelectLabel') : t('classifierSection.modelSelectLabel')}
            </label>
            <select
              className="input-base text-xs"
              id={`local-model-${kind}`}
              onChange={(e) => handleSelectLocalModel(e.target.value)}
              value={selectedLocalModelId}
            >
              <optgroup label={t('download.tierGroups.light')}>
                {grouped.light.map((m) => (
                  <option key={m.id} value={m.id}>
                    {formatOptionLabel(m)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t('download.tierGroups.balanced')}>
                {grouped.balanced.map((m) => (
                  <option key={m.id} value={m.id}>
                    {formatOptionLabel(m)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t('download.tierGroups.heavy')}>
                {grouped.heavy.map((m) => (
                  <option key={m.id} value={m.id}>
                    {formatOptionLabel(m)}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {selectedEntry && (
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              {selectedEntry.notes} ({selectedEntry.sizeMb} MB · {selectedEntry.defaultDtype} ·{' '}
              {selectedEntry.license})
              {selectedEntry.strategy
                ? ` · ${t('classifierSection.strategyLabel')}: ${selectedEntry.strategy}`
                : ''}
            </p>
          )}

          {!isLlm && selectedEntry?.supportsMatryoshka && (
            <div>
              <label
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                htmlFor="matryoshka-dim-select"
              >
                {t('classifierSection.matryoshkaLabel')}
              </label>
              <select
                className="input-base max-w-xs text-xs"
                id="matryoshka-dim-select"
                onChange={(e) => {
                  const val = e.target.value;
                  setMatryoshkaDim(val ? (Number(val) as 128 | 256 | 512 | 768) : undefined);
                }}
                value={ai.local.matryoshkaDim ?? ''}
              >
                <option value="">{t('classifierSection.matryoshkaDefault')}</option>
                {MATRYOSHKA_OPTIONS.map((dim) => (
                  <option key={dim} value={dim}>
                    {dim}d
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!isSelectedLoaded && (
              <button
                className={cx(buttonStyles({ variant: 'primary' }), 'py-1.5 text-xs')}
                disabled={isSelectedBusy}
                onClick={() => void download.start(selectedLocalModelId)}
                type="button"
              >
                {t('download.downloadBtn')}
              </button>
            )}
            {isSelectedBusy && (
              <button
                className={cx(buttonStyles({ variant: 'secondary' }), 'py-1.5 text-xs')}
                onClick={download.cancel}
                type="button"
              >
                {t('download.cancelBtn')}
              </button>
            )}
            {(isSelectedCached || isSelectedLoaded) && (
              <button
                className={cx(buttonStyles({ variant: 'ghost' }), 'py-1.5 text-xs')}
                onClick={() => void download.clearCache(selectedLocalModelId)}
                type="button"
              >
                {t('download.clearCacheBtn')}
              </button>
            )}
            <span className={diagnosticsBadgeStyles({ tone: badgeToneForStatus(effectiveStatus) })}>
              {t(`download.status.${effectiveStatus}`, { progress: download.progressPercent })}
            </span>
          </div>

          {download.state.modelId === selectedLocalModelId && download.error && (
            <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">
              {download.error}
            </p>
          )}
        </div>
      )}

      <fieldset className={modeBlockStyles({ disabled: localEnabled })} disabled={localEnabled}>
        <legend className="px-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
          {isLlm ? t('llmSection.apiBlockTitle') : t('classifierSection.apiBlockTitle')}
        </legend>

        {localEnabled && (
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            {isLlm ? t('llmSection.apiDisabledNotice') : t('classifierSection.apiDisabledNotice')}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              htmlFor={`api-provider-${kind}`}
            >
              {t('providerLabel')}
            </label>
            <select
              className="input-base text-xs"
              id={`api-provider-${kind}`}
              onChange={(e) => handleApiProviderChange(e.target.value as ApiProvider)}
              value={apiProvider}
            >
              {API_PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {t(`apiProviders.providers.${p}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              htmlFor={`api-model-${kind}`}
            >
              {t('modelIdLabel')}
            </label>
            <input
              className="input-base font-mono text-xs"
              id={`api-model-${kind}`}
              onChange={(e) => handleApiModelChange(e.target.value)}
              type="text"
              value={apiModelId}
            />
          </div>
        </div>
      </fieldset>
    </section>
  );
}
