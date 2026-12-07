'use client';

import { Rows3 } from 'lucide-react';
import { useEffect, type ReactElement } from 'react';
import { useSyncedDensity } from '../../lib/theme/theme-density-script';

const handledDensityEvents = new WeakSet<KeyboardEvent>();

function useDensityShortcut(onToggle: () => void): void {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key === '.') {
        if (handledDensityEvents.has(event)) return;
        handledDensityEvents.add(event);
        event.preventDefault();
        onToggle();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggle]);
}

export function DensityToggle(): ReactElement {
  const { density, toggleDensity } = useSyncedDensity();
  useDensityShortcut(toggleDensity);
  const isCommand = density === 'command';
  const toneClass = isCommand
    ? 'border-cobalt-border bg-cobalt-tint text-cobalt'
    : 'border-border bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink';

  return (
    <button
      type="button"
      onClick={toggleDensity}
      aria-label={
        isCommand
          ? 'Command density — switch to Calm density'
          : 'Calm density — switch to Command density'
      }
      aria-pressed={isCommand}
      title="Toggle Calm / Command density (⌘.)"
      className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${toneClass}`}
    >
      <Rows3 className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{isCommand ? 'Command' : 'Calm'}</span>
      <kbd
        aria-hidden="true"
        className="rounded border border-border-strong bg-surface px-1 py-0.5 font-mono text-[10px] leading-none text-ink-secondary"
      >
        ⌘.
      </kbd>
    </button>
  );
}
