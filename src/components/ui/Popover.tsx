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
  trigger: (props: {
    ref: (node: HTMLElement | null) => void;
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-controls': string;
  }) => ReactNode;
  content: (helpers: { close: () => void }) => ReactNode;
  placement?: Placement;
  className?: string;
}

/**
 * Single centralized Popover wrapper using actively maintained @floating-ui/react-dom
 * (offset, flip, shift, autoUpdate) with light-dismiss on outside click and Escape.
 */
export function Popover({
  trigger,
  content,
  placement = 'bottom-start',
  className = '',
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const { refs, floatingStyles } = useFloating({
    placement,
    open,
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handlePointer = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        refs.floating.current?.contains(target) ||
        wrapperRef.current?.contains(target)
      ) {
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
    <div ref={wrapperRef} className="relative inline-block">
      {trigger({
        ref: refs.setReference,
        onClick: () => setOpen((v) => !v),
        'aria-expanded': open,
        'aria-controls': popoverId,
      })}

      {open && (
        <div
          id={popoverId}
          ref={refs.setFloating}
          style={floatingStyles}
          className={`z-40 min-w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg ${className}`}
        >
          {content({ close: () => setOpen(false) })}
        </div>
      )}
    </div>
  );
}
