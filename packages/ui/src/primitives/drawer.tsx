'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentPropsWithRef, ReactElement } from 'react';
import { cn } from '../utils/cn';

export type DrawerSide = 'end' | 'start' | 'bottom';

export const Drawer = RadixDialog.Root;
export const DrawerTrigger = RadixDialog.Trigger;
export const DrawerClose = RadixDialog.Close;

const DRAWER_SIDE_CLASSES: Record<DrawerSide, string> = {
  end: 'inset-y-0 end-0 w-full max-w-[440px] border-s border-[var(--border-strong)]',
  start: 'inset-y-0 start-0 w-full max-w-[440px] border-e border-[var(--border-strong)]',
  bottom:
    'inset-x-0 bottom-0 max-h-[85dvh] rounded-t-[var(--radius-lg)] border-t border-[var(--border-strong)]',
};

export interface DrawerContentProps
  extends ComponentPropsWithRef<typeof RadixDialog.Content> {
  side?: DrawerSide | undefined;
  closeLabel?: string | undefined;
}

export function DrawerContent({
  side = 'end',
  closeLabel = 'Close drawer',
  className,
  children,
  ...props
}: DrawerContentProps): ReactElement {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-50 bg-[var(--bg-canvas)]/75" />
      <RadixDialog.Content
        data-motion-slide="true"
        className={cn(
          'fixed z-50 flex flex-col overflow-y-auto bg-[var(--bg-elevated)] p-5 text-start text-[var(--ink-primary)] shadow-[var(--elev-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
          DRAWER_SIDE_CLASSES[side],
          className,
        )}
        {...props}
      >
        {children}
        <RadixDialog.Close
          type="button"
          aria-label={closeLabel}
          className="absolute top-4 end-4 inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </RadixDialog.Close>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

export function DrawerHeader({
  className,
  ...props
}: ComponentPropsWithRef<'div'>): ReactElement {
  return (
    <div
      className={cn('flex flex-col gap-1.5 pb-4 pe-8 text-start', className)}
      {...props}
    />
  );
}

export function DrawerFooter({
  className,
  ...props
}: ComponentPropsWithRef<'div'>): ReactElement {
  return (
    <div
      className={cn(
        'mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-default)] pt-4',
        className,
      )}
      {...props}
    />
  );
}

export function DrawerTitle({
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

export function DrawerDescription({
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
