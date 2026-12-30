import { cva, type VariantProps } from 'cva';

export const badgeStyles = cva({
  base: 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
  defaultVariants: {
    variant: 'neutral',
  },
  variants: {
    variant: {
      danger: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      info: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
      neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    },
  },
});

export type BadgeVariantProps = VariantProps<typeof badgeStyles>;
