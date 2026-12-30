import { cx } from 'cva';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cardStyles, type CardVariantProps } from './styles';

export interface CardProps extends ComponentPropsWithRef<'div'>, CardVariantProps {}

function Card({ className, padding, ...props }: CardProps): ReactNode {
  return <div className={cx(cardStyles({ padding }), className)} {...props} />;
}

export { Card };
