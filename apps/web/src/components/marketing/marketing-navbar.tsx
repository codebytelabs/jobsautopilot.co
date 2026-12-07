'use client';

import { Moon, Sun } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactElement } from 'react';

type ThemeMode = 'dark' | 'light';

const NAV_ANCHORS: readonly { href: string; label: string }[] = [
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#cv-standards', label: 'CV Standards' },
  { href: '/studio', label: '3-Pane Studio' },
  { href: '#demo', label: 'Live Demo' },
  { href: '#pricing', label: 'Pricing' },
];

function applyDocumentTheme(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem('ja_theme', theme);
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

function ThemeToggleButton({ theme, onToggle }: { theme: ThemeMode; onToggle: () => void }): ReactElement {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-surface text-ink-secondary transition-colors hover:border-border-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
    >
      {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}

function NavbarActions({ theme, onToggleTheme }: { theme: ThemeMode; onToggleTheme: () => void }): ReactElement {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
      <Link
        href="/studio"
        className="hidden rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-border-strong sm:inline-flex"
      >
        Open Studio
      </Link>
      <Link
        href="/onboarding"
        className="inline-flex items-center rounded-md bg-cobalt px-3.5 py-1.5 text-sm font-medium text-surface transition-opacity hover:opacity-90"
      >
        Start
      </Link>
    </div>
  );
}

function NavLinkItem({ href, label }: { href: string; label: string }): ReactElement {
  if (href.startsWith('/')) {
    return (
      <Link href={href} className="transition-colors hover:text-ink">
        {label}
      </Link>
    );
  }
  return (
    <a href={href} className="transition-colors hover:text-ink">
      {label}
    </a>
  );
}

export function MarketingNavbar(): ReactElement {
  const [theme, setTheme] = useState<ThemeMode>('dark');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('ja_theme');
      const initial: ThemeMode = saved === 'light' ? 'light' : 'dark';
      setTheme(initial);
      document.documentElement.dataset.theme = initial;
    } catch {
      document.documentElement.dataset.theme = 'dark';
    }
  }, []);

  function handleToggleTheme(): void {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyDocumentTheme(next);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-ink">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald shadow-[0_0_10px_var(--signal-emerald)]" aria-hidden="true" />
          <span className="font-sans text-base font-semibold tracking-tight">JobsAutopilot</span>
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 text-sm text-ink-secondary lg:flex">
          {NAV_ANCHORS.map((item) => (
            <NavLinkItem key={item.href} href={item.href} label={item.label} />
          ))}
        </nav>
        <NavbarActions theme={theme} onToggleTheme={handleToggleTheme} />
      </div>
    </header>
  );
}