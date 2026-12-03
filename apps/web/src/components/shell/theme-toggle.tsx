'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'ja_theme';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function applyTheme(next: ThemeMode): void {
  document.documentElement.dataset.theme = next;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

export function ThemeToggle(): ReactElement {
  const [theme, setTheme] = useState<ThemeMode>('dark');

  useEffect(() => {
    const initial = readInitialTheme();
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);

  function handleToggle(): void {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyTheme(next);
  }

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
    >
      {isDark ? <Sun className="size-3.5" aria-hidden="true" /> : <Moon className="size-3.5" aria-hidden="true" />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
