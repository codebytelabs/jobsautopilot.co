import { Slot } from '@radix-ui/react-slot';
import { Loader2 } from 'lucide-react';
import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cn } from '../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'md' | 'sm' | 'icon' | 'touch';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  asChild?: boolean | undefined;
  isLoading?: boolean | undefined;
  leadingIcon?: ReactNode | undefined;
}

const BUTTON_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--signal-cobalt-btn)] text-[var(--ink-on-cobalt)] border border-transparent hover:bg-[var(--signal-cobalt-hover)]',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]',
  ghost:
    'bg-transparent text-[var(--ink-primary)] border border-transparent hover:bg-[var(--bg-subtle)]',
  destructive:
    'bg-[var(--signal-crimson-tint)] text-[var(--signal-crimson)] border border-[var(--signal-crimson-border)] hover:bg-[var(--bg-subtle)]',
};

const BUTTON_SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[var(--density-control-h)] ps-4 pe-4 text-sm',
  sm: 'min-h-[var(--density-control-sm-h)] ps-3 pe-3 text-xs',
  icon: 'min-h-[var(--density-control-h)] min-w-[var(--density-control-h)] p-2',
  touch: 'min-h-[var(--tap-min)] min-w-[var(--tap-min)] ps-4 pe-4 text-sm',
};

const BASE_BUTTON_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] text-start font-medium transition-colors duration-150 select-none cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]';

function ButtonIconSlot({
  isLoading,
  leadingIcon,
}: {
  isLoading: boolean;
  leadingIcon: ReactNode | undefined;
}): ReactElement | null {
  if (isLoading) {
    return <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />;
  }
  if (leadingIcon) {
    return (
      <span className="inline-flex shrink-0 items-center" aria-hidden="true">
        {leadingIcon}
      </span>
    );
  }
  return null;
}

export function Button({
  variant = 'primary',
  size = 'md',
  asChild = false,
  isLoading = false,
  leadingIcon,
  disabled,
  type,
  className,
  children,
  ...props
}: ButtonProps): ReactElement {
  const classes = cn(
    BASE_BUTTON_CLASSES,
    BUTTON_VARIANT_CLASSES[variant],
    BUTTON_SIZE_CLASSES[size],
    className,
  );
  if (asChild) {
    return (
      <Slot className={classes} {...props}>
        {children}
      </Slot>
    );
  }
  return (
    <button
      type={type ?? 'button'}
      disabled={Boolean(disabled || isLoading)}
      aria-busy={isLoading ? true : undefined}
      className={classes}
      {...props}
    >
      <ButtonIconSlot isLoading={isLoading} leadingIcon={leadingIcon} />
      {children != null ? <span>{children}</span> : null}
    </button>
  );
}
