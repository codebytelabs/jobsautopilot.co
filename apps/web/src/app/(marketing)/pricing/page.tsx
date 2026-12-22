import { RotateCcw, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { PricingSection } from '../../../components/marketing/pricing-section';
import { JsonLdScript, buildPricingJsonLd } from '../../../lib/seo/json-ld';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Transparent Pricing & Sprint Passes',
  description:
    'Compare Free Explorer, Starter ($12/mo), 30-Day Sprint ($39), 90-Day Pass ($79), and Pro ($29/mo) with 1-click cancel and 7-day fair refunds.',
  path: '/pricing',
});

function PricingHeroHeader(): ReactElement {
  return (
    <section className="border-b border-border bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 text-start sm:px-6">
        <p className="tabular-telemetry text-xs font-medium text-cobalt">
          ANTI-DARK-PATTERN PRICING
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Transparent Pricing &amp; Zero-Auto-Renew Passes
        </h1>
        <p className="mt-3 max-w-2xl text-base text-ink-secondary">
          Start free with 3 watermark-free exports and 2 Role Profiles. Upgrade to a one-time Sprint Pass or a 1-click-cancel monthly plan only when your search needs more volume.
        </p>
        <div role="note" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-border bg-amber-tint/60 px-4 py-3 text-sm text-ink">
          <div>
            <p className="font-semibold text-amber">Closed Beta (preview, no charge)</p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Free Explorer is live now as a guest local workspace with 3 free exports. Paid passes and monthly plans are previews only with zero live billing during Closed Beta.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <Link href="/signup" className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-ink hover:border-cobalt">
              Create account
            </Link>
            <Link href="/login" className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-cobalt hover:border-cobalt">
              Sign in
            </Link>
            <Link href="/studio" className="rounded-lg bg-cobalt-btn px-3 py-1.5 text-ink-on-cobalt hover:bg-cobalt-hover">
              Open Studio (guest)
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function GuaranteeCards(): ReactElement {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <article className="rounded-xl border border-border bg-surface p-6 text-start">
        <div className="flex items-center gap-2 text-cobalt">
          <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />
          <h2 id="guarantees-heading" className="font-sans text-base font-semibold text-ink">
            1-Click Cancel Guarantee
          </h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          Cancel Starter or Pro Monthly in a single click directly inside Billing with no retention maze or support tickets. One-time 30-Day and 90-Day Sprint Passes never auto-renew.
        </p>
      </article>
      <article className="rounded-xl border border-border bg-surface p-6 text-start">
        <div className="flex items-center gap-2 text-emerald">
          <RotateCcw className="size-5 shrink-0" aria-hidden="true" />
          <h2 className="font-sans text-base font-semibold text-ink">
            7-Day Fair Refund Policy
          </h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          Changed your mind or landed a role early? Request a full refund within 7 days of purchase whenever fewer than 10 tailored CVs have been exported.
        </p>
      </article>
    </div>
  );
}

function FairGuaranteesStrip(): ReactElement {
  return (
    <section aria-labelledby="guarantees-heading" className="py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <GuaranteeCards />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface-subtle px-5 py-4 text-sm">
          <p className="text-ink-secondary">
            Review full billing guarantees and local-first privacy commitments before you upgrade.
          </p>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <Link href="/terms" className="text-cobalt hover:underline">
              Terms &amp; Refund Policy
            </Link>
            <Link href="/privacy" className="text-cobalt hover:underline">
              Privacy Policy
            </Link>
            <Link href="/studio" className="rounded-lg bg-cobalt-btn px-3.5 py-2 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">
              Open CV Studio
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function PricingPage(): ReactElement {
  return (
    <>
      <JsonLdScript data={buildPricingJsonLd()} />
      <PricingHeroHeader />
      <PricingSection hideHeader />
      <FairGuaranteesStrip />
    </>
  );
}
