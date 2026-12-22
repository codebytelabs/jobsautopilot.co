'use client';

import { BrandLogo } from '@ja/ui';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type MouseEvent, type ReactElement } from 'react';
import { ThemeToggle } from '../shell/theme-toggle';

const NAV_ANCHORS: readonly { href: string; label: string }[] = [
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/#cv-standards', label: 'Templates' },
  { href: '/compare/aiapply', label: 'Compare' },
  { href: '/pricing', label: 'Pricing' },
];

function NavbarActions({ menuOpen, onToggleMenu }: { menuOpen: boolean; onToggleMenu: () => void }): ReactElement {
  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
      <div className="inline-flex [&>button]:h-10 [&>button]:w-10 2xl:[&>button]:w-auto">
        <ThemeToggle />
      </div>
      <Link href="/login" className="hidden shrink-0 whitespace-nowrap rounded-sm text-sm font-medium text-ink-secondary transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt md:inline-flex">
        Sign in
      </Link>
      <Link href="/studio" className="hidden shrink-0 whitespace-nowrap rounded-sm text-sm font-medium text-ink-secondary transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:inline-flex">
        Open Studio
      </Link>
      <Link href="/onboarding" className="inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-md bg-cobalt-btn px-3.5 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        Start Free
      </Link>
      <button
        type="button"
        aria-expanded={menuOpen}
        aria-controls="mobile-marketing-menu"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={onToggleMenu}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt lg:hidden"
      >
        {menuOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
      </button>
    </div>
  );
}

function handleAnchorClick(event: MouseEvent<HTMLAnchorElement>, href: string, onDone?: () => void): void {
  onDone?.();
  if (!href.startsWith('/#') || typeof window === 'undefined' || window.location.pathname !== '/') return;
  const target = document.getElementById(href.slice(2));
  if (!target) return;
  event.preventDefault();
  const top = target.getBoundingClientRect().top + window.scrollY - 72;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  window.history.replaceState(null, '', href);
}

function MobileNavDrawer({ open, onClose }: { open: boolean; onClose: () => void }): ReactElement | null {
  if (!open) return null;
  return (
    <nav id="mobile-marketing-menu" aria-label="Mobile navigation" className="border-t border-border bg-surface px-4 py-3 lg:hidden">
      <div className="flex flex-col gap-1">
        {NAV_ANCHORS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={(e) => handleAnchorClick(e, item.href, onClose)}
            className="rounded-md px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
          >
            {item.label}
          </Link>
        ))}
        <Link
          href="/login"
          onClick={onClose}
          className="rounded-md px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          Sign in
        </Link>
        <Link
          href="/studio"
          onClick={onClose}
          className="rounded-md px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          Open Studio
        </Link>
        <Link
          href="/onboarding"
          onClick={onClose}
          className="mt-1 inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-cobalt-btn px-3.5 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          Start Free
        </Link>
      </div>
    </nav>
  );
}

export function MarketingNavbar(): ReactElement {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/" className="flex min-w-0 shrink items-center rounded-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
          <span className="hidden sm:inline-flex">
            <BrandLogo variant="lockup" size="md" showDomain />
          </span>
          <span className="inline-flex sm:hidden">
            <BrandLogo variant="lockup" size="md" />
          </span>
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 text-sm text-ink-secondary lg:flex">
          {NAV_ANCHORS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleAnchorClick(e, item.href)}
              className="rounded-sm transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <NavbarActions menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((v) => !v)} />
      </div>
      <MobileNavDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}
