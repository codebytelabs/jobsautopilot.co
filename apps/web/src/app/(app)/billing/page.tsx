import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { BillingShell } from '../../../components/billing/billing-shell';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Billing & Sprint Passes',
  description:
    'Transparent pricing with 1-click cancel monthly plans, zero auto-renew Sprint Passes, India PPP support, and a 7-day fair refund guarantee.',
  path: '/billing',
});

export default function BillingPage(): ReactElement {
  const stripeLive = Boolean(process.env.STRIPE_SECRET_KEY);
  const razorpayLive = Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
  );

  return (
    <section
      aria-labelledby="billing-page-heading"
      className="mx-auto max-w-5xl space-y-6 py-2 text-start"
    >
      <header className="space-y-2 border-b border-border pb-4">
        <p className="tabular-telemetry text-xs font-medium text-cobalt">
          Transparent commerce
        </p>
        <h1
          id="billing-page-heading"
          className="font-serif text-3xl font-medium tracking-tight text-ink"
        >
          Billing &amp; Sprint Passes
        </h1>
        <p className="max-w-2xl text-sm text-ink-secondary">
          Anti-dark-pattern billing. One-time Sprint Passes never auto-renew, and monthly plans cancel in one click.
        </p>
      </header>
      <BillingShell stripeLive={stripeLive} razorpayLive={razorpayLive} />
    </section>
  );
}
