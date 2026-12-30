import { buttonStyles } from '@/components/ui/button/styles';
import { cx } from 'cva';
import { useLocalModelDownload } from 'libraries/local-ai';
import { useTranslation } from 'react-i18next';
import {
  downloadBannerStyles,
  downloadProgressBarFillStyles,
  downloadProgressBarTrackStyles,
} from './styles';

/**
 * Persistent background download banner for WebGPU models.
 * Must only render client-side (inside ClientOnly).
 */
export function DownloadProgressBanner() {
  const { t } = useTranslation('settings');
  const llm = useLocalModelDownload('llm');
  const classifier = useLocalModelDownload('classifier');

  const active =
    llm.status === 'downloading'
      ? { cancel: llm.cancel, progress: llm.progressPercent, state: llm.state }
      : classifier.status === 'downloading'
        ? {
            cancel: classifier.cancel,
            progress: classifier.progressPercent,
            state: classifier.state,
          }
        : null;

  if (!active) {
    return null;
  }

  return (
    <output
      aria-live="polite"
      className={cx(downloadBannerStyles({ status: 'downloading' }), 'block')}
    >
      <div className="page-container flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span aria-hidden="true" className="i-material-symbols-downloading h-4 w-4 shrink-0" />
            <span className="truncate">
              {t('download.bannerLabel', {
                model: active.state.modelId ?? '',
                progress: active.progress,
              })}
            </span>
          </div>
          <div className={downloadProgressBarTrackStyles()}>
            <div
              className={downloadProgressBarFillStyles()}
              style={{ width: `${Math.max(2, Math.min(100, active.progress))}%` }}
            />
          </div>
        </div>
        <button
          className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1 px-2.5')}
          onClick={active.cancel}
          type="button"
        >
          {t('download.cancelBtn')}
        </button>
      </div>
    </output>
  );
}
