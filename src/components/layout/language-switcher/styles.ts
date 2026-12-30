import { cva } from 'cva';

export const languageButtonStyles = cva({
  base: 'cursor-pointer rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition-colors ui-focus',
  defaultVariants: { active: false },
  variants: {
    active: {
      false:
        'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100',
      true: 'bg-teal-700 text-white dark:bg-teal-600',
    },
  },
});
