import { badgeStyles } from '@/components/ui/badge/styles';
import { buttonStyles } from '@/components/ui/button/styles';
import { cx } from 'cva';
import { Camera, Clock, GitCompare, History, RotateCcw, Sparkles, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useSnapshots } from '@/services/storage/hooks';
import { createSnapshot, deleteSnapshot } from '@/services/storage/snapshot-repository';
import type { ResumeSnapshot, SnapshotSource } from '@/types/domain';

export interface VersionHistoryPanelProps {
  activeDiffSnapshotId?: null | string;
  currentCode: string;
  onClose: () => void;
  onCompareSnapshot: (snapshot: ResumeSnapshot) => void;
  onRestoreSnapshot: (snapshot: ResumeSnapshot) => void;
  resumeId: string;
}

const SOURCE_META: Record<SnapshotSource, { className: string; label: string }> = {
  'ai-prompt': {
    className:
      'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    label: 'Antes da IA',
  },
  manual: {
    className:
      'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    label: 'Manual',
  },
  restore: {
    className:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    label: 'Backup',
  },
};

export function VersionHistoryPanel({
  activeDiffSnapshotId,
  currentCode,
  onClose,
  onCompareSnapshot,
  onRestoreSnapshot,
  resumeId,
}: VersionHistoryPanelProps) {
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const snapshots = useSnapshots(resumeId);

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createSnapshot({
        label: label.trim() || undefined,
        resumeId,
        source: 'manual',
        typstCode: currentCode,
      });
      setLabel('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <aside
      aria-label="Histórico de versões"
      className="flex h-full flex-col overflow-hidden border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
          <History className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
          Histórico ({snapshots.length})
        </div>
        <button
          aria-label="Fechar histórico"
          className={cx(buttonStyles({ variant: 'ghost' }), 'p-1')}
          onClick={onClose}
          type="button"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Create snapshot form */}
      <form
        className="shrink-0 space-y-1.5 border-b border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40"
        onSubmit={handleSaveSnapshot}
      >
        <input
          className="input-base py-1 text-xs"
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Descrição opcional (ex: antes de ajustar resumo)"
          type="text"
          value={label}
        />
        <button
          className={cx(buttonStyles({ variant: 'primary' }), 'w-full py-1.5 text-xs')}
          disabled={saving}
          type="submit"
        >
          <Camera className="h-3.5 w-3.5" />
          {saving ? 'Salvando…' : 'Salvar Snapshot Agora'}
        </button>
      </form>

      {/* Timeline */}
      <div className="min-h-0 flex-1 overflow-auto p-2.5 space-y-2">
        {snapshots.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Nenhum snapshot salvo ainda. Salve uma versão acima ou execute uma edição por IA (um
            backup automático é criado antes de cada alteração).
          </p>
        ) : (
          snapshots.map((snap) => {
            const meta = SOURCE_META[snap.source];
            const isSame = snap.typstCode === currentCode;
            const isComparing = activeDiffSnapshotId === snap.id;

            return (
              <div
                className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
                  isComparing
                    ? 'border-teal-500 bg-teal-50/50 dark:border-teal-600 dark:bg-teal-950/30'
                    : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                }`}
                key={snap.id}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {snap.label}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {new Date(snap.createdAt).toLocaleString('pt-BR')}
                      </span>
                    </div>
                  </div>
                  <button
                    aria-label={`Excluir snapshot ${snap.label}`}
                    className={cx(
                      buttonStyles({ variant: 'ghost' }),
                      'p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0',
                    )}
                    onClick={() => void deleteSnapshot(snap.id)}
                    type="button"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className={`${badgeStyles()} border text-[10px] ${meta.className}`}>
                    {snap.source === 'ai-prompt' && <Sparkles className="h-2.5 w-2.5" />}
                    {meta.label}
                  </span>
                  {isSame && (
                    <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                      Igual ao atual
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    className={cx(
                      buttonStyles({ variant: 'secondary' }),
                      'flex-1 py-1 text-[11px]',
                    )}
                    disabled={isSame}
                    onClick={() => onCompareSnapshot(snap)}
                    title={
                      isSame
                        ? 'Esta versão é idêntica ao editor atual'
                        : 'Comparar com o código atual no editor'
                    }
                    type="button"
                  >
                    <GitCompare className="h-3 w-3" />
                    Ver diff
                  </button>
                  <button
                    className={cx(
                      buttonStyles({ variant: 'secondary' }),
                      'flex-1 py-1 text-[11px]',
                    )}
                    disabled={isSame}
                    onClick={() => onRestoreSnapshot(snap)}
                    title="Reverter editor para esta versão (salva backup antes)"
                    type="button"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reverter
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
