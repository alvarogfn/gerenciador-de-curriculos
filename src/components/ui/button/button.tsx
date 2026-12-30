import { cx } from 'cva';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { buttonStyles, type ButtonVariantProps } from './styles';

export interface ButtonProps extends ComponentPropsWithRef<'button'>, ButtonVariantProps {}

function Button({ className, size, type = 'button', variant, ...props }: ButtonProps): ReactNode {
  return (
    <button className={cx(buttonStyles({ size, variant }), className)} type={type} {...props} />
  );
}

export { Button };
