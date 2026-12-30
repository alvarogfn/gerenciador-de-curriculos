import { AlertTriangle, Loader2 } from 'lucide-react';
import { useCallback, type ReactNode } from 'react';
import { Button } from '../button/button';
import { ModalRouteDialog } from '../modal-route-dialog/modal-route-dialog';
import { confirmActionStyles, confirmIconStyles, confirmWarningStyles } from './styles';

export interface ConfirmDialogProps {
  readonly busy?: boolean;
  readonly cancelLabel?: string;
  readonly confirmLabel: string;
  readonly description: string;
  readonly onClose: () => void;
  readonly onConfirm: () => Promise<void> | void;
  readonly open: boolean;
  readonly title: string;
  readonly tone?: 'danger' | 'warning';
  readonly warning?: string;
}

/**
 * Reusable warning confirmation modal built on top of ModalRouteDialog
 * so Floating UI stays strictly encapsulated in modal-route-dialog.tsx and popover.tsx.
 */
function ConfirmDialog({
  busy = false,
  cancelLabel = 'Cancelar',
  confirmLabel,
  description,
  onClose,
  onConfirm,
  open,
  title,
  tone = 'warning',
  warning,
}: ConfirmDialogProps): ReactNode {
  const handleConfirm = useCallback(() => {
    void onConfirm();
  }, [onConfirm]);

  return (
    <ModalRouteDialog onClose={onClose} open={open} size="sm" title={title}>
      <div className="p-5 space-y-4 bg-white dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div className={confirmIconStyles({ tone })}>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{description}</p>
            {warning && <p className={confirmWarningStyles({ tone })}>{warning}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <Button disabled={busy} onClick={onClose} size="sm" variant="secondary">
            {cancelLabel}
          </Button>
          <button
            className={confirmActionStyles({ tone })}
            disabled={busy}
            onClick={handleConfirm}
            type="button"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalRouteDialog>
  );
}

export { ConfirmDialog };
