import {
  FloatingFocusManager,
  FloatingOverlay,
  FloatingPortal,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

export interface ModalRouteDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  headerActions?: ReactNode;
  children: ReactNode;
  size?: 'sm' | 'lg' | 'xl' | 'full';
}

const SIZE_CLASSES: Record<NonNullable<ModalRouteDialogProps['size']>, string> = {
  sm: 'w-[min(460px,94vw)] max-h-[85vh]',
  lg: 'w-[min(920px,96vw)] max-h-[90vh]',
  xl: 'w-[min(1220px,96vw)] h-[min(860px,92vh)]',
  full: 'w-[96vw] h-[94vh]',
};

/**
 * Single centralized modal wrapper encapsulating Floating UI interactions
 * (FloatingPortal, FloatingOverlay, FloatingFocusManager, useDismiss, useRole).
 */
export function ModalRouteDialog({
  open,
  onClose,
  title,
  headerActions,
  children,
  size = 'xl',
}: ModalRouteDialogProps) {
  const { refs, context } = useFloating({
    open,
    onOpenChange: (next) => {
      if (!next) onClose();
    },
  });

  const dismiss = useDismiss(context, {
    outsidePressEvent: 'mousedown',
    escapeKey: true,
  });
  const role = useRole(context, { role: 'dialog' });
  const { getFloatingProps } = useInteractions([dismiss, role]);

  if (!open) return null;

  return (
    <FloatingPortal>
      <FloatingOverlay
        lockScroll
        className="z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px]"
      >
        <FloatingFocusManager context={context} modal>
          <div
            ref={refs.setFloating}
            {...getFloatingProps()}
            aria-label={title}
            className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl outline-none ${SIZE_CLASSES[size]}`}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
              <h1 className="truncate text-base font-semibold text-slate-900">{title}</h1>
              <div className="flex items-center gap-2">
                {headerActions}
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost p-1.5"
                  aria-label="Fechar janela"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
          </div>
        </FloatingFocusManager>
      </FloatingOverlay>
    </FloatingPortal>
  );
}
