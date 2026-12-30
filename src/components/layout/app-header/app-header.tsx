import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cx } from 'cva';
import {
  Briefcase,
  Download,
  FileCode2,
  FileText,
  FolderCheck,
  FolderOpen,
  FolderSync,
  LayoutDashboard,
  Network,
  Settings,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';
import { exportLibraryJson, importLibraryJson } from '@/services/storage/job-repository';
import {
  connectLocalFolder,
  downloadBlob,
  getStoredFolderStatus,
  reconnectStoredFolder,
  type FolderStatus,
} from '@/services/storage/local-folder-sync';
import { useSettingsStore } from '@/stores/settings-store';
import { LanguageSwitcher } from '../language-switcher/language-switcher';
import { SettingsDialog } from '../settings-dialog/settings-dialog';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

export function AppHeader() {
  const { t } = useTranslation('common');
  const apiKey = useSettingsStore((s) => s.apiKey);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [folderStatus, setFolderStatus] = useState<FolderStatus>({
    folderName: null,
    permission: 'none',
    supported: false,
  });
  const [backupMsg, setBackupMsg] = useState<null | string>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void getStoredFolderStatus().then(setFolderStatus);
  }, []);

  const handleFolderAction = async () => {
    if (folderStatus.permission === 'prompt') {
      const updated = await reconnectStoredFolder();
      setFolderStatus(updated);
      return;
    }
    const updated = await connectLocalFolder();
    setFolderStatus(updated);
  };

  const handleExportBackup = async () => {
    const json = await exportLibraryJson();
    downloadBlob(
      new Blob([json], { type: 'application/json' }),
      `backup-curriculos-${new Date().toISOString().slice(0, 10)}.json`,
    );
    setBackupMsg(t('header.backupExported'));
    setTimeout(() => setBackupMsg(null), 2500);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const stats = await importLibraryJson(text);
      setBackupMsg(t('header.backupImported', { jobs: stats.jobs, resumes: stats.resumes }));
      setTimeout(() => setBackupMsg(null), 3500);
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : t('header.backupImportError'));
      setTimeout(() => setBackupMsg(null), 4000);
    }
  };

  return (
    <>
      <header className="shrink-0 border-b border-slate-200 bg-white/95 py-2.5 backdrop-blur-sm">
        <div className="page-container px-4 space-y-2.5">
          {/* Row 1: Brand (left) + Navigation (right) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link className="flex items-center gap-2.5 text-slate-900 no-underline" to="/">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white shadow-sm">
                <FileCode2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-sm font-semibold leading-tight tracking-tight">
                  {t('brand.title')}
                </div>
                <div className="text-[11px] text-slate-500 leading-tight">
                  {t('brand.subtitle')}
                </div>
              </div>
            </Link>

            <div className="flex flex-wrap items-center justify-end gap-2.5 ml-auto">
              <LanguageSwitcher />
              <ThemeToggle />
              <div aria-hidden="true" className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
              <nav
                aria-label={t('nav.label')}
                className="flex flex-wrap items-center justify-end gap-1"
              >
                {[
                  { end: true, icon: LayoutDashboard, label: t('nav.home'), to: '/' },
                  { end: false, icon: ShieldCheck, label: t('nav.master'), to: '/master-resume' },
                  { end: false, icon: FileText, label: t('nav.resumes'), to: '/resumes' },
                  { end: false, icon: Briefcase, label: t('nav.jobs'), to: '/jobs' },
                  { end: false, icon: Network, label: t('nav.matches'), to: '/matches' },
                ].map(({ end, icon: Icon, label, to }) => (
                  <NavLink
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors no-underline ${
                        isActive
                          ? 'bg-teal-50 text-teal-800 border border-teal-200/80 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                      }`
                    }
                    end={end}
                    key={to}
                    to={to}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>

          {/* Row 2: Utility actions (left-aligned) */}
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
            {folderStatus.supported ? (
              <button
                className={`${buttonStyles({ variant: 'secondary' })} text-xs py-1.5 ${
                  folderStatus.permission === 'granted'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : folderStatus.permission === 'prompt'
                      ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                      : ''
                }`}
                onClick={handleFolderAction}
                title={t('header.folderTitle')}
                type="button"
              >
                {folderStatus.permission === 'granted' ? (
                  <>
                    <FolderCheck className="h-3.5 w-3.5" />
                    {folderStatus.folderName}
                  </>
                ) : folderStatus.permission === 'prompt' ? (
                  <>
                    <FolderSync className="h-3.5 w-3.5" />
                    {t('header.reconnectFolder')}
                  </>
                ) : (
                  <>
                    <FolderOpen className="h-3.5 w-3.5" />
                    {t('header.connectFolder')}
                  </>
                )}
              </button>
            ) : (
              <span
                className={cx(badgeStyles(), 'bg-slate-100 text-slate-600 border border-slate-200')}
                title={t('header.downloadModeTitle')}
              >
                {t('header.downloadMode')}
              </span>
            )}

            <button
              className={cx(buttonStyles({ variant: 'ghost' }), 'text-xs py-1.5')}
              onClick={handleExportBackup}
              title={t('header.backupTitle')}
              type="button"
            >
              <Download className="h-3.5 w-3.5" />
              {t('header.backup')}
            </button>

            <button
              className={cx(buttonStyles({ variant: 'ghost' }), 'text-xs py-1.5')}
              onClick={() => importRef.current?.click()}
              title={t('header.restoreTitle')}
              type="button"
            >
              <Upload className="h-3.5 w-3.5" />
              {t('header.restore')}
            </button>
            <input
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportBackup}
              ref={importRef}
              type="file"
            />

            <button
              className={`${buttonStyles({ variant: 'secondary' })} text-xs py-1.5 ${
                apiKey ? 'border-teal-300 bg-teal-50/60 text-teal-900' : ''
              }`}
              onClick={() => setSettingsOpen(true)}
              type="button"
            >
              <Settings className="h-3.5 w-3.5" />
              {apiKey ? t('header.opencodeConnected') : t('header.configureOpencode')}
            </button>

            {backupMsg && (
              <span
                className={cx(
                  badgeStyles(),
                  'bg-emerald-50 text-emerald-800 border border-emerald-200',
                )}
              >
                {backupMsg}
              </span>
            )}
          </div>
        </div>
      </header>

      <SettingsDialog onClose={() => setSettingsOpen(false)} open={settingsOpen} />
    </>
  );
}
