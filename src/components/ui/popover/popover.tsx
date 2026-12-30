import {
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
  type Placement,
} from '@floating-ui/react-dom';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export interface PopoverProps {
  className?: string;
  content: (helpers: { close: () => void }) => ReactNode;
  placement?: Placement;
  trigger: (props: {
    'aria-controls': string;
    'aria-expanded': boolean;
    onClick: () => void;
    ref: (node: HTMLElement | null) => void;
  }) => ReactNode;
}

/**
 * Single centralized Popover wrapper using actively maintained @floating-ui/react-dom
 * (offset, flip, shift, autoUpdate) with light-dismiss on outside click and Escape.
 */
export function Popover({
  className = '',
  content,
  placement = 'bottom-start',
  trigger,
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const { floatingStyles, refs } = useFloating({
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
    open,
    placement,
    whileElementsMounted: autoUpdate,
  });

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handlePointer = (e: MouseEvent) => {
      const target = e.target as Node;
      if (refs.floating.current?.contains(target) || wrapperRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handlePointer);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handlePointer);
    };
  }, [open, refs.floating]);

  return (
    <div className="relative inline-block" ref={wrapperRef}>
      {trigger({
        'aria-controls': popoverId,
        'aria-expanded': open,
        onClick: () => setOpen((v) => !v),
        ref: refs.setReference,
      })}

      {open && (
        <div
          className={`z-40 min-w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg ${className}`}
          id={popoverId}
          ref={refs.setFloating}
          style={floatingStyles}
        >
          {content({ close: () => setOpen(false) })}
        </div>
      )}
    </div>
  );
}
