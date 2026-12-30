import { cva } from 'cva';

export const diagnosticsBadgeStyles = cva({
  base: 'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
  defaultVariants: {
    tone: 'neutral',
  },
  variants: {
    tone: {
      danger:
        'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200',
      neutral:
        'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
      ok: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
      warn: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
    },
  },
});
