'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import {
  type ComponentPropsWithRef,
  type ReactElement,
  type ReactNode,
  useEffect,
} from 'react';
import { cn } from '../utils/cn';

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string | undefined;
  description?: string | undefined;
  label?: string | undefined;
  shortcutEnabled?: boolean | undefined;
  children: ReactNode;
}

function useCommandPaletteShortcut(
  enabled: boolean,
  open: boolean,
  onOpenChange: (open: boolean) => void,
): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onOpenChange, open]);
}

export function CommandPalette({
  open,
  onOpenChange,
  title = 'Command palette',
  description = 'Search jobs, verified facts, country compliance packs, or quick actions.',
  label = 'Global command menu',
  shortcutEnabled = true,
  children,
}: CommandPaletteProps): ReactElement {
  useCommandPaletteShortcut(shortcutEnabled, open, onOpenChange);

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-[var(--bg-canvas)]/75" />
        <RadixDialog.Content
          className="fixed inset-x-0 top-[14vh] z-50 mx-auto max-h-[80dvh] w-[min(calc(100vw-2rem),620px)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-start text-[var(--ink-primary)] shadow-[var(--elev-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <RadixDialog.Title className="sr-only">{title}</RadixDialog.Title>
          <RadixDialog.Description className="sr-only">{description}</RadixDialog.Description>
          <Command label={label} className="flex flex-col overflow-hidden">
            {children}
          </Command>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export interface CommandPaletteInputProps
  extends ComponentPropsWithRef<typeof Command.Input> {
  ariaLabel?: string | undefined;
}

export function CommandPaletteInput({
  ariaLabel,
  placeholder = 'Paste a job URL, search Fact F-042, or switch country…',
  className,
  ...props
}: CommandPaletteInputProps): ReactElement {
  return (
    <div className="flex items-center gap-2.5 border-b border-[var(--border-default)] ps-3.5 pe-3.5">
      <Search className="h-4 w-4 shrink-0 text-[var(--ink-tertiary)]" aria-hidden="true" />
      <Command.Input
        aria-label={ariaLabel ?? placeholder}
        placeholder={placeholder}
        className={cn(
          'h-12 w-full rounded bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function CommandPaletteList({
  className,
  ...props
}: ComponentPropsWithRef<typeof Command.List>): ReactElement {
  return (
    <Command.List
      className={cn('max-h-[56dvh] overflow-y-auto p-2 text-start', className)}
      {...props}
    />
  );
}

export function CommandPaletteEmpty({
  className,
  ...props
}: ComponentPropsWithRef<typeof Command.Empty>): ReactElement {
  return (
    <Command.Empty
      className={cn('py-8 text-center text-sm text-[var(--ink-secondary)]', className)}
      {...props}
    />
  );
}

export function CommandPaletteGroup({
  className,
  ...props
}: ComponentPropsWithRef<typeof Command.Group>): ReactElement {
  return (
    <Command.Group
      className={cn(
        'p-1 text-[var(--ink-primary)] [&_[cmdk-group-heading]]:ps-2 [&_[cmdk-group-heading]]:pe-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--ink-tertiary)]',
        className,
      )}
      {...props}
    />
  );
}

export function CommandPaletteItem({
  className,
  ...props
}: ComponentPropsWithRef<typeof Command.Item>): ReactElement {
  return (
    <Command.Item
      className={cn(
        'flex min-h-[36px] cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] ps-2.5 pe-2.5 py-2 text-start text-sm text-[var(--ink-primary)] select-none aria-selected:bg-[var(--signal-cobalt-tint)] aria-selected:text-[var(--signal-cobalt)] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export function CommandPaletteSeparator({
  className,
  ...props
}: ComponentPropsWithRef<typeof Command.Separator>): ReactElement {
  return (
    <Command.Separator
      className={cn('my-1.5 h-px bg-[var(--border-default)]', className)}
      {...props}
    />
  );
}

export function CommandPaletteShortcut({
  className,
  ...props
}: ComponentPropsWithRef<'kbd'>): ReactElement {
  return (
    <kbd
      className={cn(
        'ms-auto rounded-[var(--radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-subtle)] ps-1.5 pe-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-tertiary)]',
        className,
      )}
      {...props}
    />
  );
}
