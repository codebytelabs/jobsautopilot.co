'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import type { EntitlementState } from '../../lib/billing/entitlements';
import { getCatalogEntry } from '../../lib/billing/plan-catalog';
import { PLANS, type PlanId } from '../../lib/billing/plans';
import {
  formatExportQuota,
  formatInr,
  formatUsd,
  type CheckoutNotice,
} from './billing-helpers';
import { PauseCancelPanel } from './pause-cancel-panel';
import { RefundRequestDialog } from './refund-request-dialog';

export function PreviewModeBanner({
  stripeLive,
  razorpayLive,
}: {
  stripeLive: boolean;
  razorpayLive: boolean;
}): ReactElement {
  if (stripeLive && razorpayLive) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-border bg-emerald-tint/50 px-4 py-3 text-sm text-ink">
        <span className="font-medium text-emerald">Live Checkout Active</span>
        <span className="text-ink-secondary">Stripe &amp; Razorpay gateways are ready for live payments.</span>
      </div>
    );
  }
  return (
    <div role="note" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-border bg-amber-tint/60 px-4 py-3 text-sm text-ink">
      <div>
        <p className="font-semibold text-amber">Closed Beta (preview, no charge). Free Explorer exports are live now.</p>
        <p className="text-xs text-ink-secondary">
          Paid Sprint &amp; Pro checkout activates at public launch. Selecting a plan previews your selection with zero live charges.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <Link href="/login" className="rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-cobalt hover:border-cobalt">
          Sign in
        </Link>
        <Link href="/signup" className="rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-ink hover:border-cobalt">
          Create account
        </Link>
        <span className="rounded-full border border-amber-border bg-surface px-2.5 py-0.5 text-xs font-medium text-amber">Closed Beta</span>
      </div>
    </div>
  );
}

function resolveCardCtaLabel(id: PlanId, isCurrent: boolean, previewMode: boolean): string {
  if (isCurrent) return 'Current plan';
  if (id === 'aim_free') return 'Included free';
  return previewMode ? 'Preview plan (no charge)' : 'Choose plan';
}

function resolveCardTone(disabled: boolean, highlighted: boolean): string {
  if (disabled) return 'border border-border bg-surface-subtle text-ink-tertiary cursor-default';
  if (highlighted) return 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover cursor-pointer';
  return 'border border-border-strong bg-surface-subtle text-ink hover:border-cobalt cursor-pointer';
}

type BillingPlanCardProps = {
  id: PlanId;
  isCurrent: boolean;
  highlighted: boolean;
  previewMode?: boolean;
  onSelect: (planId: PlanId) => void;
};

export function BillingPlanCard({ id, isCurrent, highlighted, previewMode = true, onSelect }: BillingPlanCardProps): ReactElement {
  const plan = PLANS[id];
  const isSub = plan.stripeMode === 'subscription';
  const inrLabel = formatInr(getCatalogEntry(id)?.priceInrPaise, isSub);
  const disabled = isCurrent || id === 'aim_free';
  const badgeText = id === 'aim_free' ? 'Pilot Free' : plan.neverAutoRenew ? 'Zero Auto-Renew' : '1-Click Cancel';
  const cadenceLabel = isSub ? '/ month' : plan.durationDays ? 'one-time' : 'pilot allowance';

  return (
    <article className={`flex flex-col justify-between rounded-xl border p-5 text-start ${highlighted ? 'border-cobalt bg-surface shadow-sm' : 'border-border bg-surface'}`}>
      <div className="space-y-2">
        <div className="flex flex-col items-start gap-1.5">
          <h3 className="font-sans text-sm font-semibold leading-snug text-ink">{plan.label}</h3>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${plan.neverAutoRenew ? 'border-emerald-border bg-emerald-tint text-emerald' : 'border-cobalt-border bg-cobalt-tint text-cobalt'}`}>
            {badgeText}
          </span>
        </div>
        <p className="flex items-baseline gap-1">
          <strong className="tabular-telemetry text-2xl font-semibold text-ink"><bdi dir="ltr">{formatUsd(plan.priceUsdCents)}</bdi></strong>
          <span className="text-xs text-ink-tertiary">{cadenceLabel}</span>
        </p>
        <p className="tabular-telemetry text-xs font-semibold text-ink">{formatExportQuota(plan)}</p>
        <p className="text-xs text-ink-secondary">{plan.description}</p>
        {inrLabel ? <p className="text-xs font-medium text-cobalt">India PPP: <bdi dir="ltr">{inrLabel}</bdi> via Razorpay</p> : null}
      </div>
      <button type="button" disabled={disabled} onClick={() => onSelect(id)} className={`mt-5 inline-flex w-full items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${resolveCardTone(disabled, highlighted)}`}>
        {resolveCardCtaLabel(id, isCurrent, previewMode)}
      </button>
    </article>
  );
}

export function GuaranteesGrid({
  entitlement,
  onPortalAction,
  onRequestRefund,
}: {
  entitlement: EntitlementState | null;
  onPortalAction: (action: 'pause' | 'resume' | 'cancel') => void;
  onRequestRefund: () => Promise<{ outcome: 'refund' | 'ticket'; message?: string }>;
}): ReactElement {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="cancel-guarantee-heading" className="space-y-3 rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="cancel-guarantee-heading" className="font-sans text-base font-semibold text-ink">1-Click Cancel Guarantee</h2>
          <span className="rounded-full bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">No Traps</span>
        </div>
        <p className="text-sm text-ink-secondary">Monthly subscriptions pause or cancel in one step — zero retention mazes or exit surveys.</p>
        {entitlement ? <PauseCancelPanel entitlement={entitlement} onPause={() => onPortalAction('pause')} onResume={() => onPortalAction('resume')} onCancel={() => onPortalAction('cancel')} /> : null}
      </section>
      <section aria-labelledby="refund-policy-heading" className="space-y-3 rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="refund-policy-heading" className="font-sans text-base font-semibold text-ink">7-Day Fair Refund Policy</h2>
          <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-medium text-emerald">Self-Serve</span>
        </div>
        <RefundRequestDialog onSubmit={onRequestRefund} />
      </section>
    </div>
  );
}

export function CheckoutNoticeBanner({ notice }: { notice: CheckoutNotice | null }): ReactElement | null {
  if (!notice) return null;
  const cadence = notice.mode === 'payment' ? 'one-time payment, never auto-renews' : 'monthly, 1-click cancel';
  return (
    <p role="status" className="rounded-xl border border-cobalt-border bg-cobalt-tint/60 px-4 py-3 text-sm text-ink">
      {notice.live ? 'Redirecting to checkout: ' : 'Closed Beta preview prepared (no charge): '}
      <strong>{PLANS[notice.planId].label}</strong> ({cadence}).
    </p>
  );
}
