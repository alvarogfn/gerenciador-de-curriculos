import { cva } from 'cva';

export const modeBlockStyles = cva({
  base: 'space-y-3 rounded-lg border p-3.5 transition-opacity',
  defaultVariants: {
    disabled: false,
  },
  variants: {
    disabled: {
      false: 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/40',
      true: 'border-slate-200 bg-slate-50 opacity-55 dark:border-slate-800 dark:bg-slate-900/20',
    },
  },
});

export const switchButtonStyles = cva({
  base: 'relative inline-flex h-6 w-11 min-h-6 min-w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-45',
  defaultVariants: {
    checked: false,
  },
  variants: {
    checked: {
      false: 'bg-slate-300 dark:bg-slate-700',
      true: 'bg-teal-600 dark:bg-teal-500',
    },
  },
});

export const switchThumbStyles = cva({
  base: 'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
  defaultVariants: {
    checked: false,
  },
  variants: {
    checked: {
      false: 'translate-x-0',
      true: 'translate-x-5',
    },
  },
});
