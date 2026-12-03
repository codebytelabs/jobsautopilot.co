import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cn } from '../utils/cn';

export type BadgeVariant = 'neutral' | 'cobalt' | 'emerald' | 'amber' | 'crimson';

export interface BadgeProps extends ComponentPropsWithRef<'span'> {
  variant?: BadgeVariant | undefined;
  icon?: ReactNode | undefined;
}

const BADGE_VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border-[var(--border-strong)]',
  cobalt:
    'bg-[var(--signal-cobalt-tint)] text-[var(--signal-cobalt)] border-[var(--signal-cobalt-border)]',
  emerald:
    'bg-[var(--signal-emerald-tint)] text-[var(--signal-emerald)] border-[var(--signal-emerald-border)]',
  amber:
    'bg-[var(--signal-amber-tint)] text-[var(--signal-amber)] border-[var(--signal-amber-border)]',
  crimson:
    'bg-[var(--signal-crimson-tint)] text-[var(--signal-crimson)] border-[var(--signal-crimson-border)]',
};

export function Badge({
  variant = 'neutral',
  icon,
  className,
  children,
  ...props
}: BadgeProps): ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border ps-2 pe-2 py-0.5 text-start text-xs font-medium leading-tight',
        BADGE_VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {icon ? (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </span>
  );
}
