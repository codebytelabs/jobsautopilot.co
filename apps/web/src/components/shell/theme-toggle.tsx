'use client';

import { Moon, Sun } from 'lucide-react';
import type { ReactElement } from 'react';
import { useSyncedTheme } from '../../lib/theme/theme-density-script';

export function ThemeToggle(): ReactElement {
  const { theme, toggleTheme } = useSyncedTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
    >
      {isDark ? (
        <Sun className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
