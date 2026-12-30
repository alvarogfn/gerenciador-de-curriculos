import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  connectLocalFolder,
  getStoredFolderStatus,
  reconnectStoredFolder,
  type FolderStatus,
} from '@/services/storage/local-folder-sync';

export function LocalFolderSection() {
  const { t } = useTranslation('settings');
  const [status, setStatus] = useState<FolderStatus>({
    folderName: null,
    permission: 'none',
    supported: false,
  });

  useEffect(() => {
    void getStoredFolderStatus().then(setStatus);
  }, []);

  const handleAction = async () => {
    const updated =
      status.permission === 'prompt' ? await reconnectStoredFolder() : await connectLocalFolder();
    setStatus(updated);
  };

  return (
    <section className={cx(cardStyles(), 'p-5 space-y-3')}>
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="i-material-symbols-folder-open h-5 w-5 text-teal-600" />
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t('localFolder.title')}
        </h2>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">{t('localFolder.description')}</p>

      {status.supported ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            className={cx(buttonStyles({ variant: 'secondary' }), 'text-xs py-1.5')}
            onClick={() => void handleAction()}
            type="button"
          >
            {status.permission === 'prompt'
              ? t('localFolder.reconnectBtn')
              : t('localFolder.connectBtn')}
          </button>
          {status.permission === 'granted' && status.folderName && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {t('localFolder.connected', { folder: status.folderName })}
            </span>
          )}
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">{t('localFolder.unsupported')}</p>
      )}
    </section>
  );
}
