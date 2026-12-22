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
    id: 'aim_free',
    name: 'Free Explorer',
    price: '$0',
    cadence: 'forever',
    summary: '3 shared PDF/DOCX downloads (pilot allowance; print, preview, and copy free), 2 Role Profiles, and a 7-day trial on 1 active prep loop.',
    ctaLabel: 'Start Free',
    ctaHref: '/onboarding',
    highlighted: false,
    features: [
      '3 shared PDF/DOCX downloads (pilot allowance; print, preview, and copy free)',
      'Up to 2 saved Role Profiles · 1 active prep loop (7-day trial)',
      'Unlimited CV editing, Paper Preview, Print & text copy',
      'Guided Apply Kit for human-reviewed applications',
    ],
  },
  {
    id: 'starter_monthly',
    name: 'Starter / Grad & PPP',
    price: '$12',
    cadence: '/ month',
    altPricing: 'India PPP: \u20b9399 / month via Razorpay',
    badge: 'Grad & PPP',
    summary: 'Built for grads and steady searchers with 50 exports/month and 1-click cancel.',
    ctaLabel: 'Preview Starter ($12/mo)',
    ctaHref: '/billing?plan=starter_monthly',
    highlighted: false,
    features: [
      '50 matched CV & Cover Letter exports (.PDF, .DOCX, .TeX, .YAML)',
      '3 Role Profiles & 2 continuous parallel Autopilot loops',
      'ATS X-Ray Keyword Matrix with Fact-Locked Bullet Weave',
      'Guided Apply Kit (Copy Vault + Open Posting) & 1-click cancel',
    ],
  },
  {
    id: 'sprint_30d',
    name: '30-Day Sprint Pass',
    price: '$39',
    cadence: 'one-time · Zero Auto-Renew',
    altPricing: 'India PPP: \u20b91,299 one-time via Razorpay',
    badge: 'Most Popular',
    summary: 'Full power for a focused 30-day job search sprint. Single payment, never auto-renews.',
    ctaLabel: 'Preview 30-Day Sprint ($39)',
    ctaHref: '/billing?plan=sprint_30d',
    highlighted: true,
    features: [
      '120 CV & Cover Letter exports across all 5 RenderCV themes',
      '5 Role Profiles & 5 continuous parallel Autopilot loops',
      'Guided Apply Kit (Copy Answer Vault + Open Official Posting)',
      'Single payment with Zero Auto-Renew guarantee',
    ],
  },
  {
    id: 'pass_90d',
    name: '90-Day Pass & Pro',
    price: '$79',
    cadence: 'one-time · Zero Auto-Renew',
    altPricing: 'Or Pro Monthly ($29 / month · 1-click cancel)',
    badge: 'Extended Sprint',
    summary: '90-day one-time pass ($79) or rolling Pro Monthly ($29/mo) for longer searches.',
    ctaLabel: 'Explore 90d & Pro',
    ctaHref: '/billing?plan=pass_90d',
    highlighted: false,
    features: [
      '360 exports (90d Pass) or 150/mo (Pro Monthly)',
      '5 Role Profiles & 5 continuous parallel Autopilot loops',
      'Interview Prep Studio & Warm Referral Hub included',
      'Guided Apply Kit (You Always Review & Submit) & Zero Auto-Renew',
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
      <div className="mt-6">
        <Link href={tier.ctaHref} className={`inline-flex min-h-[42px] w-full items-center justify-center whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${ctaClass}`}>
          {tier.ctaLabel}
        </Link>
        {tier.id !== 'aim_free' ? (
          <p className="mt-1.5 text-center text-[11px] font-medium text-amber">
            Closed Beta (preview, no charge)
          </p>
        ) : null}
      </div>
    </article>
  );
}

function PricingComparisonBar(): ReactElement {
  const links = [
    { href: '/compare/aiapply', label: 'JobsAutopilot vs AIApply →' },
    { href: '/compare/jobright', label: 'JobsAutopilot vs Jobright →' },
    { href: '/terms', label: '7-Day Fair Refund Policy →' },
  ] as const;

  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-5 py-3.5 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-medium text-ink">Comparing options?</span>
        <span className="text-xs text-ink-secondary">
          Cloud accounts:{' '}
          <Link href="/login" className="font-medium text-cobalt hover:underline">
            Sign in
          </Link>
          {' · '}
          <Link href="/signup" className="font-medium text-cobalt hover:underline">
            Create account
          </Link>
        </span>
      </div>
      <nav aria-label="Comparison and refund policy links" className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded font-medium text-cobalt transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export interface PricingSectionProps {
  hideHeader?: boolean;
}

function PricingHeader(): ReactElement {
  return (
    <div className="max-w-2xl text-start">
      <h2 id="pricing-heading" className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Start free. Sprint when you are ready.
      </h2>
      <p className="mt-3 text-base text-ink-secondary">
        Every tier keeps your Base CV 100% grounded in verified facts. Sprint passes never auto-renew, and free editing, preview, print, and text copy stay open forever.
      </p>
    </div>
  );
}

export function PricingSection({ hideHeader = false }: PricingSectionProps = {}): ReactElement {
  const gridMargin = hideHeader ? '' : 'mt-10';
  return (
    <section
      id="pricing"
      aria-label={hideHeader ? 'Pricing tiers' : undefined}
      aria-labelledby={hideHeader ? undefined : 'pricing-heading'}
      className="border-b border-border bg-surface-subtle/50 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {hideHeader ? null : <PricingHeader />}
        <div className={gridMargin}>
          {hideHeader ? null : (
            <p className="mb-4 inline-flex items-center rounded-full border border-amber-border bg-amber-tint/60 px-3 py-1 text-xs font-medium text-amber">
              Closed Beta (preview, no charge): Paid passes preview selection only with no live billing.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRICING_TIERS.map((tier) => (
              <PricingCard key={tier.id} tier={tier} />
            ))}
          </div>
        </div>
        <PricingComparisonBar />
      </div>
    </section>
  );
}
