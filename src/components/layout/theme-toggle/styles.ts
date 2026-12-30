import { cva } from 'cva';

export const themeThumbStyles = cva({
  base: 'flex h-5.5 w-5.5 items-center justify-center rounded-full bg-white text-amber-500 shadow-sm transition-transform duration-200 dark:bg-slate-900 dark:text-teal-300',
  defaultVariants: { isDark: false },
  variants: {
    isDark: {
      false: 'translate-x-0',
      true: 'translate-x-5',
    },
  },
});
