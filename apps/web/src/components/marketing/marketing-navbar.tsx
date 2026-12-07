import { BrandLogo } from '@ja/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { ThemeToggle } from '../shell/theme-toggle';

const NAV_ANCHORS: readonly { href: string; label: string }[] = [
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/#cv-standards', label: 'CV Standards' },
  { href: '/studio', label: '3-Pane Studio' },
  { href: '/tools', label: 'Free Tools' },
  { href: '/#pricing', label: 'Pricing' },
];

function NavbarActions(): ReactElement {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <ThemeToggle />
      <Link
        href="/studio"
        className="hidden rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-border-strong sm:inline-flex"
      >
        Open Studio
      </Link>
      <Link
        href="/onboarding"
        className="inline-flex items-center rounded-md bg-cobalt-btn px-3.5 py-1.5 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
      >
        Start
      </Link>
    </div>
  );
}

export function MarketingNavbar(): ReactElement {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center text-ink">
          <BrandLogo variant="lockup" size="md" showDomain />
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 text-sm text-ink-secondary lg:flex">
          {NAV_ANCHORS.map((item) => (
            <Link key={item.href} href={item.href} className="transition-colors hover:text-ink">
              {item.label}
            </Link>
          ))}
        </nav>
        <NavbarActions />
      </div>
    </header>
  );
}
