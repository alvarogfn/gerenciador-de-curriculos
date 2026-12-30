import { cva, type VariantProps } from 'cva';

export const buttonStyles = cva({
  base: 'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus',
  defaultVariants: {
    size: 'md',
    variant: 'primary',
  },
  variants: {
    size: {
      icon: 'p-1.5',
      md: 'px-3.5 py-2',
      sm: 'px-3 py-1.5 text-xs',
      xs: 'px-2.5 py-1 text-xs',
    },
    variant: {
      danger: 'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800',
      ghost:
        'bg-transparent text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700',
      primary:
        'bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900 dark:bg-teal-600 dark:hover:bg-teal-500 shadow-sm',
      secondary:
        'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700',
    },
  },
});

export type ButtonVariantProps = VariantProps<typeof buttonStyles>;
