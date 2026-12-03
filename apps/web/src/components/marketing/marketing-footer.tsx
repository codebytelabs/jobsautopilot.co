import Link from 'next/link';
import type { ReactElement } from 'react';

interface FooterLink {
  href: string;
  label: string;
}

const PRODUCT_LINKS: readonly FooterLink[] = [
  { href: '/autopilot', label: 'Autopilot Command Center' },
  { href: '/jobs', label: 'Jobs Portal' },
  { href: '/applications', label: 'Applied Dashboard' },
  { href: '/profiles', label: 'My Profiles & CVs' },
  { href: '/onboarding', label: '2-Min Setup Wizard' },
];

const UTILITY_LINKS: readonly FooterLink[] = [
  { href: '/tools/visa-checker', label: 'Official Visa Sponsor Checker' },
  { href: '/tools/ghost-check', label: 'Active Role Freshness Checker' },
  { href: '/tools/cv-lint', label: 'Local CV Format Checker' },
  { href: '/tools/linkedin-audit', label: 'LinkedIn 14-Point Profile Audit' },
  { href: '/tools', label: 'All Free Utilities' },
];

function FooterLinkColumn({
  heading,
  links,
}: {
  heading: string;
  links: readonly FooterLink[];
}): ReactElement {
  return (
    <div className="text-start">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">{heading}</h2>
      <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
        {links.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="transition-colors hover:text-ink">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MarketingFooter(): ReactElement {
  return (
    <footer className="bg-surface/60 py-12">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3">
        <div className="text-start">
          <div className="flex items-center gap-2 text-ink">
            <span className="h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
            <span className="font-sans text-sm font-semibold tracking-tight">JobsAutopilot · Hybrid AI Engine</span>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-secondary">
            Upload one Base CV, run parallel Role Loops globally, and apply 24/7 with full transparency and zero invented claims.
          </p>
        </div>
        <FooterLinkColumn heading="Autopilot Workspace" links={PRODUCT_LINKS} />
        <FooterLinkColumn heading="Free Career Utilities" links={UTILITY_LINKS} />
      </div>
      <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-border px-4 pt-6 text-xs text-ink-tertiary sm:px-6">
        <span>© 2026 JobsAutopilot. Multi-Profile Global Job Hunting on Autopilot.</span>
        <Link href="/settings" className="transition-colors hover:text-ink">
          Privacy &amp; Workspace Settings
        </Link>
      </div>
    </footer>
  );
}
