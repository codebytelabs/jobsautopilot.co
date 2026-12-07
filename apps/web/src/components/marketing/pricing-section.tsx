import { Check } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';

interface PricingTier {
  id: string;
  name: string;
  price: string;
  cadence: string;
  summary: string;
  badge?: string;
  ctaLabel: string;
  ctaHref: string;
  highlighted: boolean;
  features: readonly string[];
}

const PRICING_TIERS: readonly PricingTier[] = [
  {
    id: 'free',
    name: 'Free Explorer',
    price: '$0',
    cadence: 'forever',
    summary: 'Upload your Base CV, spin up your first Role Loop, and preview live re-stitching.',
    ctaLabel: 'Start Free',
    ctaHref: '/onboarding',
    highlighted: false,
    features: [
      '1 Active Role Loop across any region',
      'Full Jobs Portal with match breakdowns',
      'Live per-job CV re-stitch preview',
      'Browser Quick-Fill companion access',
    ],
  },
  {
    id: 'pro',
    name: 'Autopilot Pro',
    price: '$29',
    cadence: '/ month',
    badge: 'Most Popular',
    summary: 'Full 24/7 Hybrid Autopilot across 5 parallel Role Loops and global regions.',
    ctaLabel: 'Launch Autopilot Pro',
    ctaHref: '/onboarding',
    highlighted: true,
    features: [
      'Up to 5 parallel Role Loops globally',
      '24/7 direct ATS auto-apply + Dream Holds',
      'Full Application Transparency & CV diffs',
      'Auto-tracking email & reply pipeline',
    ],
  },
  {
    id: 'sprint',
    name: 'Sprint Pass',
    price: '$79',
    cadence: '/ 90 days',
    summary: 'One-time 90-day intensive pass with zero recurring subscription commitment.',
    ctaLabel: 'View Sprint Pass',
    ctaHref: '/billing',
    highlighted: false,
    features: [
      'Everything in Autopilot Pro for 90 days',
      'Priority interview prep cheat-sheets',
      'Custom paste-URL instant re-stitching',
      'Single payment, no auto-renewal lock-in',
    ],
  },
];

function PricingCard({ tier }: { tier: PricingTier }): ReactElement {
  const cardBorder = tier.highlighted ? 'border-cobalt bg-surface shadow-sm' : 'border-border bg-surface';
  const ctaClass = tier.highlighted
    ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover'
    : 'border border-border-strong bg-surface-subtle text-ink hover:border-cobalt';

  return (
    <article className={`flex flex-col justify-between rounded-xl border p-6 text-start ${cardBorder}`}>
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-sans text-base font-semibold text-ink">{tier.name}</h3>
          {tier.badge ? (
            <span className="rounded-full bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">{tier.badge}</span>
          ) : null}
        </div>
        <p className="mt-4 flex items-baseline gap-1.5">
          <span className="tabular-telemetry text-3xl font-semibold text-ink"><bdi dir="ltr">{tier.price}</bdi></span>
          <span className="text-xs text-ink-tertiary">{tier.cadence}</span>
        </p>
        <p className="mt-2 text-sm text-ink-secondary">{tier.summary}</p>
        <ul className="mt-5 space-y-2.5 text-sm text-ink-secondary">
          {tier.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>
      <Link
        href={tier.ctaHref}
        className={`mt-6 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${ctaClass}`}
      >
        {tier.ctaLabel}
      </Link>
    </article>
  );
}

export function PricingSection(): ReactElement {
  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="border-b border-border py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl text-start">
          <p className="tabular-telemetry text-xs font-medium uppercase tracking-wider text-cobalt">Simple Pricing</p>
          <h2 id="pricing-heading" className="mt-2 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Start free. Scale when your Role Loops take off.
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            Every tier keeps your Base CV 100% grounded in verified facts with zero hidden lock-in.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PRICING_TIERS.map((tier) => (
            <PricingCard key={tier.id} tier={tier} />
          ))}
        </div>
      </div>
    </section>
  );
}
