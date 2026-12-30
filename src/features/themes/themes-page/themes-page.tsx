import { AppHeader } from '@/components/layout/app-header/app-header';
import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cardStyles } from '@/components/ui/card/styles';
import { useMasterProfile } from '@/services/storage/hooks';
import {
  createEmptyMasterProfile,
  hasMasterProfileContent,
} from '@/services/storage/master-resume-export';
import {
  DEFAULT_MUSTACHE_THEME_CODE,
  MASTER_RESUME_PLACEHOLDERS,
  renderTypstTheme,
} from '@/services/themes/mustache-renderer';
import { BUILT_IN_THEMES, type ResumeTheme, useThemeStore } from '@/stores/theme-store';
import { cx } from 'cva';
import { CodeEditor, type CodeEditorHandle, type MustachePlaceholder } from 'libraries/code-editor';
import { Copy, Palette, Plus, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function ThemesPage() {
  const { i18n, t } = useTranslation('themes');
  const isEn = i18n.language.startsWith('en');

  const masterProfile = useMasterProfile();
  const customThemes = useThemeStore((s) => s.customThemes);
  const createTheme = useThemeStore((s) => s.createTheme);
  const updateTheme = useThemeStore((s) => s.updateTheme);
  const deleteTheme = useThemeStore((s) => s.deleteTheme);
  const duplicateTheme = useThemeStore((s) => s.duplicateTheme);

  const allThemes: readonly ResumeTheme[] = useMemo(
    () => [...BUILT_IN_THEMES, ...customThemes],
    [customThemes],
  );

  const [selectedId, setSelectedId] = useState<string>(BUILT_IN_THEMES[0].id);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const codeEditorRef = useRef<CodeEditorHandle>(null);

  const selectedTheme = allThemes.find((theme) => theme.id === selectedId) ?? BUILT_IN_THEMES[0];
  const isBuiltIn = Boolean(selectedTheme.builtIn);

  const mustachePlaceholders: readonly MustachePlaceholder[] = useMemo(
    () =>
      MASTER_RESUME_PLACEHOLDERS.map((item) => ({
        detail: isEn ? item.descriptionEn : item.descriptionPt,
        key: item.key,
      })),
    [isEn],
  );

  const previewSource = useMemo(() => {
    const profile = masterProfile ?? createEmptyMasterProfile();
    return renderTypstTheme(selectedTheme.code, profile);
  }, [masterProfile, selectedTheme.code]);

  const handleCreate = () => {
    const created = createTheme({
      code: DEFAULT_MUSTACHE_THEME_CODE,
      description: '',
      name: `${t('createButton')} ${customThemes.length + 1}`,
    });
    setSelectedId(created.id);
    setActiveTab('editor');
  };

  const handleDuplicate = () => {
    const copy = duplicateTheme(selectedTheme);
    setSelectedId(copy.id);
    setActiveTab('editor');
  };

  const handleDelete = () => {
    if (isBuiltIn) return;
    deleteTheme(selectedTheme.id);
    setSelectedId(BUILT_IN_THEMES[0].id);
  };

  const handleInsertPlaceholder = (key: string) => {
    if (isBuiltIn) return;
    const token = `{{${key}}}`;
    if (codeEditorRef.current) {
      codeEditorRef.current.insertAtCursor(token);
      return;
    }
    updateTheme(selectedTheme.id, { code: `${selectedTheme.code}\n${token}` });
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface-page dark:bg-surface-page-dark">
      <AppHeader />
      <main className="page-container flex-1 space-y-5 px-4 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800/80 dark:bg-teal-950/60 dark:text-teal-300">
              <Palette className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                {t('title')}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t('pageSubtitle')}{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-teal-800 dark:bg-slate-800 dark:text-teal-300">
                  {'{{ }}'}
                </code>
              </p>
            </div>
          </div>

          <button
            className={cx(buttonStyles({ variant: 'primary' }), 'px-3.5 py-2 text-xs')}
            onClick={handleCreate}
            type="button"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('createButton')}
          </button>
        </header>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
          {/* Theme list */}
          <aside className={cx(cardStyles(), 'h-fit space-y-1.5 p-3')}>
            {allThemes.map((theme) => {
              const active = theme.id === selectedTheme.id;
              return (
                <button
                  className={cx(
                    'flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                    active
                      ? 'border-teal-300 bg-teal-50 text-teal-900 font-medium dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-200'
                      : 'border-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70',
                  )}
                  key={theme.id}
                  onClick={() => setSelectedId(theme.id)}
                  type="button"
                >
                  <span className="truncate">{theme.name}</span>
                  {theme.builtIn ? (
                    <span className={badgeStyles({ variant: 'neutral' })}>{t('builtInBadge')}</span>
                  ) : null}
                </button>
              );
            })}
          </aside>

          {/* Theme editor + placeholders */}
          <section className={cx(cardStyles(), 'space-y-4 p-4 sm:p-5')}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  className={cx(
                    'rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                    activeTab === 'editor'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
                  )}
                  onClick={() => setActiveTab('editor')}
                  type="button"
                >
                  {t('editorTab')}
                </button>
                <button
                  className={cx(
                    'rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                    activeTab === 'preview'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
                  )}
                  onClick={() => setActiveTab('preview')}
                  type="button"
                >
                  {t('previewTab')}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  className={cx(buttonStyles({ variant: 'secondary' }), 'px-3 py-1.5 text-xs')}
                  onClick={handleDuplicate}
                  type="button"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {t('duplicateButton')}
                </button>
                {!isBuiltIn ? (
                  <button
                    className={cx(buttonStyles({ variant: 'danger' }), 'px-3 py-1.5 text-xs')}
                    onClick={handleDelete}
                    type="button"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('deleteButton')}
                  </button>
                ) : null}
              </div>
            </div>

            {isBuiltIn ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                {t('readOnlyNotice')}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {t('nameLabel')}
                </span>
                <input
                  className="input-base"
                  disabled={isBuiltIn}
                  onChange={(e) => updateTheme(selectedTheme.id, { name: e.target.value })}
                  type="text"
                  value={selectedTheme.name}
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {t('descriptionLabel')}
                </span>
                <input
                  className="input-base"
                  disabled={isBuiltIn}
                  onChange={(e) => updateTheme(selectedTheme.id, { description: e.target.value })}
                  type="text"
                  value={selectedTheme.description}
                />
              </label>
            </div>

            {/* Placeholders chips */}
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="space-y-0.5">
                <h2 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t('placeholdersTitle')}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('placeholdersHint')}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MASTER_RESUME_PLACEHOLDERS.map((item) => (
                  <button
                    className="rounded-md border border-teal-200 bg-white px-2 py-1 font-mono text-[11px] text-teal-800 transition-colors hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer dark:border-teal-800 dark:bg-slate-950 dark:text-teal-300 dark:hover:bg-teal-950/60"
                    disabled={isBuiltIn}
                    key={item.key}
                    onClick={() => handleInsertPlaceholder(item.key)}
                    title={isEn ? item.descriptionEn : item.descriptionPt}
                    type="button"
                  >
                    {`{{${item.key}}}`}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'editor' ? (
              <div className="space-y-1">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('codeLabel')}
                </span>
                <div className="h-[440px] overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                  <CodeEditor
                    editorRef={codeEditorRef}
                    mustachePlaceholders={mustachePlaceholders}
                    onChange={(code) => updateTheme(selectedTheme.id, { code })}
                    readOnly={isBuiltIn}
                    value={selectedTheme.code}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {!hasMasterProfileContent(masterProfile) ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('emptyMasterNote')}
                  </p>
                ) : null}
                <pre className="max-h-[500px] overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {previewSource}
                </pre>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('savedHint')}</p>
          </section>
        </div>
      </main>
    </div>
  );
}
