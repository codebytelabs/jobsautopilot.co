import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface BdiRunProps extends Omit<ComponentPropsWithRef<'bdi'>, 'dir'> {
  children: ReactNode;
  mono?: boolean | undefined;
}

export function BdiRun({
  children,
  mono = true,
  className,
  ...props
}: BdiRunProps): ReactElement {
  return (
    <bdi
      dir="ltr"
      className={cn(
        'inline-block align-baseline tabular-nums',
        mono && 'font-telemetry font-mono',
        className,
      )}
      {...props}
    >
      {children}
    </bdi>
  );
}
