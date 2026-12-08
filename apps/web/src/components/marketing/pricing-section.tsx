import { Check } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';

interface PricingTier {
  id: string;
  name: string;
  price: string;
  cadence: string;
  altPricing?: string;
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
    summary: 'Upload your Base CV, run 1 Role Loop, and inspect live Fact-Locked previews.',
    ctaLabel: 'Start Free',
    ctaHref: '/onboarding',
    highlighted: false,
    features: [
      '1 Role Loop across 120+ Global Boards',
      'Live CV Preview with verified fact links',
      '4 Free Verification Tools included',
      '1-Click HITL Extension Quick-Fill & Guided Apply Kit',
    ],
  },
  {
    id: 'starter',
    name: 'Starter / Grad & PPP',
    price: '$12',
    cadence: '/ month',
    badge: 'Grad & PPP',
    summary: 'Built for grads and regional purchasing power parity with unlimited exports.',
    ctaLabel: 'Start Starter Plan',
    ctaHref: '/billing',
    highlighted: false,
    features: [
      '2 Role Loops · student & regional PPP friendly',
      'Unlimited Fact-Locked Tailoring & True .PDF/.DOCX Exports',
      'ATS X-Ray diagnostics on every role',
      '1-Click HITL Extension Quick-Fill & Guided Apply Kit',
    ],
  },
  {
    id: 'sprint-30d',
    name: '30-Day Sprint Pass',
    price: '$39',
    cadence: 'one-time · Zero Auto-Renew',
    badge: 'Most Popular',
    summary: 'Full Pro power for a focused 30-day job search sprint — never auto-renews.',
    ctaLabel: 'Get 30-Day Sprint Pass',
    ctaHref: '/billing',
    highlighted: true,
    features: [
      '5 Parallel Loops with Priority LLM Tailoring',
      'Interview Prep Studio & Warm Referral Hub',
      '1-Click HITL Extension Quick-Fill & Guided Apply Kit',
      'Single payment — never auto-renews',
    ],
  },
  {
    id: 'sprint-90d-pro',
    name: '90-Day Job Hunt Pass',
    price: '$79',
    cadence: 'one-time · Zero Auto-Renew',
    altPricing: 'Or Pro Monthly ($29 / month · 1-click cancel)',
    badge: 'Extended Sprint',
    summary: 'Extended 90-day sprint or rolling active search with 1-click cancel.',
    ctaLabel: 'View 90-Day & Pro Plans',
    ctaHref: '/billing',
    highlighted: false,
    features: [
      'Extended 90-day sprint or rolling active search',
      '5 Parallel Loops & Priority LLM Tailoring',
      'Interview Prep Studio & Warm Referral Hub',
      '1-Click HITL Extension Quick-Fill & Guided Apply Kit',
    ],
  },
];

function FeatureList({ features }: { features: readonly string[] }): ReactElement {
  return (
    <ul className="mt-5 space-y-2.5 text-sm text-ink-secondary">
      {features.map((feat) => (
        <li key={feat} className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
          <span>{feat}</span>
        </li>
      ))}
    </ul>
  );
}

function PricingCard({ tier }: { tier: PricingTier }): ReactElement {
  const cardBorder = tier.highlighted ? 'border-cobalt bg-surface shadow-sm' : 'border-border bg-surface';
  const ctaClass = tier.highlighted
    ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover'
    : 'border border-border-strong bg-surface-subtle text-ink hover:border-cobalt';

  return (
    <article className={`flex flex-col justify-between rounded-xl border p-6 text-start ${cardBorder}`}>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-sans text-base font-semibold text-ink">{tier.name}</h3>
          {tier.badge ? (
            <span className="rounded-full bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">{tier.badge}</span>
          ) : null}
        </div>
        <p className="mt-4 flex flex-wrap items-baseline gap-1.5">
          <span className="tabular-telemetry text-3xl font-semibold text-ink"><bdi dir="ltr">{tier.price}</bdi></span>
          <span className="text-xs text-ink-tertiary">{tier.cadence}</span>
        </p>
        {tier.altPricing ? <p className="mt-1 text-xs font-medium text-cobalt">{tier.altPricing}</p> : null}
        <p className="mt-2 text-sm text-ink-secondary">{tier.summary}</p>
        <FeatureList features={tier.features} />
      </div>
      <Link href={tier.ctaHref} className={`mt-6 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${ctaClass}`}>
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
          <p className="tabular-telemetry text-xs font-medium uppercase tracking-wider text-cobalt">
            Anti-Dark-Pattern Pricing
          </p>
          <h2 id="pricing-heading" className="mt-2 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Start free. Sprint when you are ready.
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            Every tier keeps your Base CV 100% grounded in verified facts. Sprint passes never auto-renew, and you stay in control of every submission.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRICING_TIERS.map((tier) => (
            <PricingCard key={tier.id} tier={tier} />
          ))}
        </div>
      </div>
    </section>
  );
}
