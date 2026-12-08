import { ArrowUpRight, Compass } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { ReferralOutreachStudio } from '../../../components/career/referral-outreach-studio';

export default function ReferralsPage(): ReactElement {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded border border-emerald-border bg-emerald-tint px-2 py-0.5 text-xs font-semibold text-emerald">
              Fact-locked outreach
            </span>
            <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-tertiary">
              <li>Public Boolean discovery</li>
              <li>Grounded templates</li>
              <li>Local tracker</li>
            </ul>
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
            Warm Referrals &amp; Insider Outreach
          </h1>
          <p className="max-w-2xl text-sm text-ink-secondary">
            Discover public team contacts without automation or scraping, draft outreach grounded in your verified Base CV bullets, and track replies per company.
          </p>
        </div>
        <Link
          href="/career"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-border-strong"
        >
          <Compass className="size-3.5 text-cobalt" aria-hidden="true" />
          <span>Career Hub</span>
          <ArrowUpRight className="size-3.5 icon-directional text-ink-tertiary" aria-hidden="true" />
        </Link>
      </header>

      <ReferralOutreachStudio />
    </div>
  );
}
