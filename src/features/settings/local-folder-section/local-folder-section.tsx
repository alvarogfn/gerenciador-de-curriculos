import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { cx } from 'cva';
import { Download, FolderCheck, FolderOpen, FolderSync, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { exportLibraryJson, importLibraryJson } from '@/services/storage/job-repository';
import {
  connectLocalFolder,
  downloadBlob,
  getStoredFolderStatus,
  reconnectStoredFolder,
  type FolderStatus,
} from '@/services/storage/local-folder-sync';

export function LocalFolderSection() {
  const { t } = useTranslation(['settings', 'common']);
  const [status, setStatus] = useState<FolderStatus>({
    folderName: null,
    permission: 'none',
    supported: false,
  });
  const [backupMsg, setBackupMsg] = useState<null | string>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void getStoredFolderStatus().then(setStatus);
  }, []);

  const handleAction = async () => {
    const updated =
      status.permission === 'prompt' ? await reconnectStoredFolder() : await connectLocalFolder();
    setStatus(updated);
  };

  const handleExportBackup = async () => {
    const json = await exportLibraryJson();
    downloadBlob(
      new Blob([json], { type: 'application/json' }),
      `backup-curriculos-${new Date().toISOString().slice(0, 10)}.json`,
    );
    setBackupMsg(t('common:header.backupExported'));
    setTimeout(() => setBackupMsg(null), 2500);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const stats = await importLibraryJson(text);
      setBackupMsg(t('common:header.backupImported', { jobs: stats.jobs, resumes: stats.resumes }));
      setTimeout(() => setBackupMsg(null), 3500);
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : t('common:header.backupImportError'));
      setTimeout(() => setBackupMsg(null), 4000);
    }
  };

  return (
    <section className={cx(cardStyles(), 'p-5 space-y-4')}>
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="i-material-symbols-folder-open h-5 w-5 text-teal-600" />
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t('settings:localFolder.title')}
        </h2>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">
        {t('settings:localFolder.description')}
      </p>

      <div className="flex flex-wrap items-center gap-2.5">
        {status.supported ? (
          <button
            className={cx(
              buttonStyles({ variant: 'secondary' }),
              'py-1.5 text-xs',
              status.permission === 'granted'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200'
                : status.permission === 'prompt'
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
                  : '',
            )}
            onClick={() => void handleAction()}
            title={t('common:header.folderTitle')}
            type="button"
          >
            {status.permission === 'granted' ? (
              <>
                <FolderCheck className="h-3.5 w-3.5" />
                {t('settings:localFolder.connected', { folder: status.folderName ?? '' })}
              </>
            ) : status.permission === 'prompt' ? (
              <>
                <FolderSync className="h-3.5 w-3.5" />
                {t('settings:localFolder.reconnectBtn')}
              </>
            ) : (
              <>
                <FolderOpen className="h-3.5 w-3.5" />
                {t('settings:localFolder.connectBtn')}
              </>
            )}
          </button>
        ) : (
          <span
            className={cx(
              badgeStyles(),
              'border border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
            )}
            title={t('common:header.downloadModeTitle')}
          >
            {t('common:header.downloadMode')}
          </span>
        )}

        <button
          className={cx(buttonStyles({ variant: 'secondary' }), 'py-1.5 text-xs')}
          onClick={() => void handleExportBackup()}
          title={t('common:header.backupTitle')}
          type="button"
        >
          <Download className="h-3.5 w-3.5" />
          {t('common:header.backup')}
        </button>

        <button
          className={cx(buttonStyles({ variant: 'secondary' }), 'py-1.5 text-xs')}
          onClick={() => importRef.current?.click()}
          title={t('common:header.restoreTitle')}
          type="button"
        >
          <Upload className="h-3.5 w-3.5" />
          {t('common:header.restore')}
        </button>
        <input
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => void handleImportBackup(e)}
          ref={importRef}
          type="file"
        />

        {backupMsg && (
          <span
            className={cx(
              badgeStyles(),
              'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200',
            )}
          >
            {backupMsg}
          </span>
        )}
      </div>
    </section>
  );
}
