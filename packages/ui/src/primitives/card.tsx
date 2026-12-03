import type { ComponentPropsWithRef, ReactElement } from 'react';
import { cn } from '../utils/cn';

export type CardVariant = 'default' | 'subtle' | 'elevated';
export type CardAccentEdge = 'none' | 'cobalt' | 'emerald' | 'amber' | 'crimson';

export interface CardProps extends ComponentPropsWithRef<'div'> {
  variant?: CardVariant | undefined;
  accentEdge?: CardAccentEdge | undefined;
}

const CARD_VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'bg-[var(--bg-surface)] border-[var(--border-default)] shadow-[var(--elev-1)]',
  subtle: 'bg-[var(--bg-subtle)] border-[var(--border-default)]',
  elevated: 'bg-[var(--bg-elevated)] border-[var(--border-strong)] shadow-[var(--elev-2)]',
};

const CARD_ACCENT_CLASSES: Record<CardAccentEdge, string> = {
  none: '',
  cobalt: 'border-s-2 border-s-[var(--signal-cobalt)]',
  emerald: 'border-s-2 border-s-[var(--signal-emerald)]',
  amber: 'border-s-2 border-s-[var(--signal-amber-ring)]',
  crimson: 'border-s-2 border-s-[var(--signal-crimson)]',
};

export function Card({
  variant = 'default',
  accentEdge = 'none',
  className,
  ...props
}: CardProps): ReactElement {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-md)] border text-start text-[var(--ink-primary)]',
        CARD_VARIANT_CLASSES[variant],
        CARD_ACCENT_CLASSES[accentEdge],
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: ComponentPropsWithRef<'div'>): ReactElement {
  return (
    <div
      className={cn(
        'flex flex-col gap-1.5 p-[var(--density-card-pad)] pb-3 text-start',
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: ComponentPropsWithRef<'h3'>): ReactElement {
  return (
    <h3
      className={cn(
        'text-sm font-semibold leading-snug tracking-[-0.01em] text-[var(--ink-primary)]',
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: ComponentPropsWithRef<'p'>): ReactElement {
  return (
    <p
      className={cn('text-sm text-[var(--ink-secondary)]', className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: ComponentPropsWithRef<'div'>): ReactElement {
  return (
    <div
      className={cn('p-[var(--density-card-pad)] pt-0 text-start', className)}
      {...props}
    />
  );
}

export function CardFooter({
  className,
  ...props
}: ComponentPropsWithRef<'div'>): ReactElement {
  return (
    <div
      className={cn(
        'flex items-center gap-2 border-t border-[var(--border-default)] p-[var(--density-card-pad)] pt-3 text-start',
        className,
      )}
      {...props}
    />
  );
}
