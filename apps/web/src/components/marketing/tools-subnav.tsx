'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactElement } from 'react';

interface ToolNavItem {
  href: string;
  label: string;
}

const TOOL_NAV_ITEMS: readonly ToolNavItem[] = [
  { href: '/tools', label: 'All Tools' },
  { href: '/tools/visa-checker', label: 'Visa Checker' },
  { href: '/tools/ghost-check', label: 'Freshness Check' },
  { href: '/tools/cv-lint', label: 'CV Lint' },
  { href: '/tools/linkedin-audit', label: 'LinkedIn Audit' },
];

function isToolActive(pathname: string, href: string): boolean {
  if (href === '/tools') return pathname === '/tools';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ToolsSubnav(): ReactElement {
  const pathname = usePathname();

  return (
    <nav aria-label="Free tools navigation" className="mb-6 flex flex-wrap items-center gap-2 border-b border-border pb-4">
      {TOOL_NAV_ITEMS.map((item) => {
        const active = isToolActive(pathname, item.href);
        const pillTone = active
          ? 'border-cobalt-border bg-cobalt-tint font-medium text-cobalt'
          : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink';
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-xs transition-colors ${pillTone}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
