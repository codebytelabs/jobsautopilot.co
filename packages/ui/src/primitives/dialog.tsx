'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentPropsWithRef, ReactElement } from 'react';
import { cn } from '../utils/cn';

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogPortal = RadixDialog.Portal;
export const DialogClose = RadixDialog.Close;

export function DialogOverlay({
  className,
  ...props
}: ComponentPropsWithRef<typeof RadixDialog.Overlay>): ReactElement {
  return (
    <RadixDialog.Overlay
      className={cn(
        'fixed inset-0 z-50 bg-[var(--bg-canvas)]/80 backdrop-blur-[1px]',
        className,
      )}
      {...props}
    />
  );
}

export interface DialogContentProps
  extends ComponentPropsWithRef<typeof RadixDialog.Content> {
  closeLabel?: string | undefined;
  showCloseButton?: boolean | undefined;
}

export function DialogContent({
  closeLabel = 'Close dialog',
  showCloseButton = true,
  className,
  children,
  ...props
}: DialogContentProps): ReactElement {
  return (
    <DialogPortal>
      <DialogOverlay />
      <RadixDialog.Content
        className={cn(
          'fixed inset-0 z-50 m-auto h-fit max-h-[80dvh] w-[min(calc(100vw-2rem),32rem)] overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 text-start text-[var(--ink-primary)] shadow-[var(--elev-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton ? (
          <RadixDialog.Close
            type="button"
            aria-label={closeLabel}
            className="absolute top-4 end-4 inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </RadixDialog.Close>
        ) : null}
      </RadixDialog.Content>
    </DialogPortal>
  );
}

export function DialogHeader({
  className,
  ...props
}: ComponentPropsWithRef<'div'>): ReactElement {
  return (
    <div
      className={cn('flex flex-col gap-1.5 pe-8 text-start', className)}
      {...props}
    />
  );
}

export function DialogFooter({
  className,
  ...props
}: ComponentPropsWithRef<'div'>): ReactElement {
  return (
    <div
      className={cn('mt-5 flex flex-wrap items-center justify-end gap-2', className)}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: ComponentPropsWithRef<typeof RadixDialog.Title>): ReactElement {
  return (
    <RadixDialog.Title
      className={cn(
        'text-base font-semibold leading-snug tracking-[-0.015em] text-[var(--ink-primary)]',
        className,
      )}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentPropsWithRef<typeof RadixDialog.Description>): ReactElement {
  return (
    <RadixDialog.Description
      className={cn('text-sm leading-relaxed text-[var(--ink-secondary)]', className)}
      {...props}
    />
  );
}
