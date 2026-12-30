import { AlertTriangle, Loader2 } from 'lucide-react';
import { ModalRouteDialog } from './ModalRouteDialog';

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  warning?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'warning' | 'danger';
  busy?: boolean;
}

/**
 * Reusable warning confirmation modal built on top of ModalRouteDialog
 * so Floating UI stays strictly encapsulated in ModalRouteDialog.tsx and Popover.tsx.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  warning,
  confirmLabel,
  cancelLabel = 'Cancelar',
  tone = 'warning',
  busy = false,
}: ConfirmDialogProps) {
  const isDanger = tone === 'danger';

  return (
    <ModalRouteDialog open={open} onClose={onClose} title={title} size="sm">
      <div className="p-5 space-y-4 bg-white dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              isDanger
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                : 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{description}</p>
            {warning && (
              <p
                className={`rounded-lg border px-3 py-2 text-xs ${
                  isDanger
                    ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                    : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
                }`}
              >
                {warning}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            className="btn-secondary text-xs py-1.5 px-3"
            onClick={onClose}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white transition-colors disabled:opacity-60 cursor-pointer ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-amber-600 hover:bg-amber-700'
            }`}
            onClick={() => void onConfirm()}
            disabled={busy}
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalRouteDialog>
  );
}
