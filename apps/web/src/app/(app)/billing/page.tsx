import type { ReactElement } from 'react';
import { BillingShell } from '../../../components/billing/billing-shell';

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
        <p className="tabular-telemetry text-xs font-medium uppercase tracking-wider text-cobalt">
          Transparent Commerce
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
