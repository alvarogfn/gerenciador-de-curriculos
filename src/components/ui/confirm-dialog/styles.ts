import { cva } from 'cva';

export const confirmIconStyles = cva({
  base: 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
  defaultVariants: { tone: 'warning' },
  variants: {
    tone: {
      danger: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
      warning: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    },
  },
});

export const confirmWarningStyles = cva({
  base: 'rounded-lg border px-3 py-2 text-xs',
  defaultVariants: { tone: 'warning' },
  variants: {
    tone: {
      danger:
        'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200',
      warning:
        'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200',
    },
  },
});

export const confirmActionStyles = cva({
  base: 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white transition-colors disabled:opacity-60 cursor-pointer ui-focus',
  defaultVariants: { tone: 'warning' },
  variants: {
    tone: {
      danger: 'bg-rose-600 hover:bg-rose-700',
      warning: 'bg-amber-600 hover:bg-amber-700',
    },
  },
});
