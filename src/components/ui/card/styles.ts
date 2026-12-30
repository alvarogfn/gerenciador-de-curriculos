import { cva, type VariantProps } from 'cva';

export const cardStyles = cva({
  base: 'bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:border-slate-700/80',
  defaultVariants: {
    padding: 'none',
  },
  variants: {
    padding: {
      lg: 'p-6',
      md: 'p-4',
      none: '',
      sm: 'p-3',
    },
  },
});

export type CardVariantProps = VariantProps<typeof cardStyles>;
