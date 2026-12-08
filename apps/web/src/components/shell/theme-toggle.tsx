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
      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle 2xl:px-3"
    >
      {isDark ? (
        <Sun className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="hidden 2xl:inline">{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
