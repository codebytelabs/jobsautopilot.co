import { BrandLogo } from '@ja/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';

interface FooterLink {
  href: string;
  label: string;
}

const PRODUCT_LINKS: readonly FooterLink[] = [
  { href: '/studio', label: 'Studio' },
  { href: '/autopilot', label: 'Autopilot Command Center' },
  { href: '/jobs', label: 'Jobs Portal' },
  { href: '/applications', label: 'Applied Dashboard' },
  { href: '/profiles', label: 'My Profiles & CVs' },
  { href: '/onboarding', label: '2-Min Setup Wizard' },
];

const STANDARD_LINKS: readonly FooterLink[] = [
  { href: '/#cv-standards', label: 'Global CV Standards' },
  { href: '/#how-it-works', label: 'How Autopilot Works' },
  { href: '/pricing', label: 'Starter & Pricing' },
  { href: '/compare/aiapply', label: 'JobsAutopilot vs AIApply' },
  { href: '/compare/jobright', label: 'JobsAutopilot vs Jobright' },
  { href: '/compare/kickresume', label: 'JobsAutopilot vs Kickresume' },
];

const TRUST_LINKS: readonly FooterLink[] = [
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms & 7-Day Refund' },
  { href: '/settings', label: 'Privacy & Data Controls' },
  { href: '/investors', label: 'Investors' },
  { href: '/#faq', label: 'FAQ' },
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
    <footer className="border-t border-border bg-surface/60 py-12">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-4">
        <div className="text-start">
          <Link href="/" className="inline-flex items-center text-ink">
            <BrandLogo variant="lockup" size="sm" showDomain />
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-secondary">
            Upload one Base CV, run parallel Role Loops globally, and prepare fact-locked application packets with full transparency and zero invented claims.
          </p>
        </div>
        <FooterLinkColumn heading="Autopilot Workspace" links={PRODUCT_LINKS} />
        <FooterLinkColumn heading="Standards & Compare" links={STANDARD_LINKS} />
        <FooterLinkColumn heading="Trust & Legal" links={TRUST_LINKS} />
      </div>
      <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-border px-4 pt-6 text-xs text-ink-tertiary sm:px-6">
        <span>© 2026 JobsAutopilot. Multi-Profile Global Job Hunting on Autopilot.</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/privacy" className="transition-colors hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="transition-colors hover:text-ink">
            Terms &amp; Refunds
          </Link>
          <Link href="/settings" className="transition-colors hover:text-ink">
            Workspace Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
