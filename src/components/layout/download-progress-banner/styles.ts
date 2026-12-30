import { cva } from 'cva';

export const downloadBannerStyles = cva({
  base: 'sticky bottom-0 z-40 border-t border-teal-200 bg-teal-50/95 px-4 py-2.5 text-teal-950 backdrop-blur-sm dark:border-teal-800 dark:bg-teal-950/95 dark:text-teal-100',
  defaultVariants: {
    status: 'downloading',
  },
  variants: {
    status: {
      downloading: '',
      error:
        'border-rose-200 bg-rose-50/95 text-rose-900 dark:border-rose-800 dark:bg-rose-950/95 dark:text-rose-100',
    },
  },
});

export const downloadProgressBarTrackStyles = cva({
  base: 'h-1.5 w-full overflow-hidden rounded-full bg-teal-200/70 dark:bg-teal-900',
});

export const downloadProgressBarFillStyles = cva({
  base: 'h-full rounded-full bg-teal-600 transition-all duration-200 dark:bg-teal-400',
});
