import { cx } from 'cva';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { badgeStyles, type BadgeVariantProps } from './styles';

export interface BadgeProps extends ComponentPropsWithRef<'span'>, BadgeVariantProps {}

function Badge({ className, variant, ...props }: BadgeProps): ReactNode {
  return <span className={cx(badgeStyles({ variant }), className)} {...props} />;
}

export { Badge };
