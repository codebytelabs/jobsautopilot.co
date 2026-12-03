import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';

interface NavLinkItem {
  href: string;
  label: string;
  code: string;
}

const DESKTOP_NAV_ITEMS: readonly NavLinkItem[] = [
  { href: '/today', label: 'Today', code: '01' },
  { href: '/queue', label: 'Aim Queue', code: '02' },
  { href: '/ledger', label: 'Truth Ledger', code: '03' },
  { href: '/relay', label: 'Apply Relay', code: '04' },
  { href: '/tracker', label: 'Tracker', code: '05' },
  { href: '/offers', label: 'Offers', code: '06' },
  { href: '/settings', label: 'Settings', code: '07' },
];

const MOBILE_NAV_ITEMS: readonly NavLinkItem[] = [
  { href: '/today', label: 'Today', code: '01' },
  { href: '/queue', label: 'Queue', code: '02' },
  { href: '/ledger', label: 'Ledger', code: '03' },
  { href: '/tracker', label: 'Tracker', code: '04' },
];

function DesktopRail(): ReactElement {
  return (
    <aside
      aria-label="Primary workspace navigation"
      className="hidden w-60 shrink-0 flex-col border-e border-border bg-surface p-4 md:flex"
    >
      <Link href="/" className="mb-6 block font-serif text-lg font-medium text-ink">
        JobsAutopilot
      </Link>
      <nav className="flex flex-col gap-1">
        {DESKTOP_NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-10 items-center justify-between rounded-md px-3 py-2 text-sm text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <span>{item.label}</span>
            <bdi dir="ltr" className="tabular-telemetry text-xs text-ink-tertiary">
              {item.code}
            </bdi>
          </Link>
        ))}
      </nav>
    </aside>
  );
}

function MobileTabBar(): ReactElement {
  return (
    <nav
      aria-label="Mobile workspace navigation"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-surface md:hidden"
    >
      {MOBILE_NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex min-h-11 items-center justify-center text-xs font-medium text-ink-secondary hover:text-ink"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export default function AppShellLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <a href="#main-content" className="skip-link">
        Skip to workspace content
      </a>
      <DesktopRail />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-4 md:px-6">
          <span className="text-xs font-medium text-ink-secondary">
            Archival Ledger · Verified Facts Only
          </span>
          <span className="tabular-telemetry text-xs text-ink-tertiary">
            Fabrication Gate: <bdi dir="ltr">0.0%</bdi>
          </span>
        </header>
        <main id="main-content" className="flex-1 p-4 pb-20 md:p-6 md:pb-6">
          {children}
        </main>
      </div>
      <MobileTabBar />
    </div>
  );
}
