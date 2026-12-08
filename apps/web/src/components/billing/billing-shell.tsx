'use client';

import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import type { EntitlementState } from '../../lib/billing/entitlements';
import { getCatalogEntry } from '../../lib/billing/plan-catalog';
import { PLANS, planShowsExpiryBadge, type PlanId } from '../../lib/billing/plans';
import { PauseCancelPanel } from './pause-cancel-panel';
import { RefundRequestDialog } from './refund-request-dialog';
import { UsageMeter } from './usage-meter';

export interface BillingShellProps {
  stripeLive?: boolean;
  razorpayLive?: boolean;
}

interface CheckoutNotice {
  mode: string | null;
  live: boolean;
  planId: PlanId;
}

const DEFAULT_ENTITLEMENT: EntitlementState = {
  userId: '',
  planId: 'aim_free',
  active: true,
  expiresAt: null,
  purchasedAt: null,
  tailoredCvsUsed: 0,
  tailoredCvsLimit: 3,
  provider: null,
  subscriptionId: null,
  paused: false,
};

const PURCHASABLE_PLANS: readonly PlanId[] = ['starter_monthly', 'sprint_30d', 'pass_90d', 'pro_monthly'];

function formatExpiry(iso: string | null): string | null {
  return iso ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso)) : null;
}

function formatUsd(cents: number): string {
  return cents === 0 ? '$0' : `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function formatInr(paise: number | null | undefined, isMonthly: boolean): string | null {
  if (!paise) return null;
  const rupees = Math.round(paise / 100).toLocaleString('en-IN');
  return isMonthly ? `\u20b9${rupees}/mo` : `\u20b9${rupees}`;
}

async function postRefundRequest(): Promise<{ outcome: 'refund' | 'ticket'; message?: string; entitlement?: EntitlementState }> {
  const res = await fetch('/api/v1/billing/refund-request', { method: 'POST' });
  return (await res.json()) as { outcome: 'refund' | 'ticket'; message?: string; entitlement?: EntitlementState };
}

async function postCheckout(planId: PlanId): Promise<CheckoutNotice | null> {
  const res = await fetch('/api/v1/billing/checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ plan_id: planId, provider: 'stripe' }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { live?: boolean; url?: string; mode?: string; session?: { mode?: string } };
  if (data.live && data.url) window.location.assign(data.url);
  return { mode: data.mode ?? data.session?.mode ?? null, live: Boolean(data.live), planId };
}

function PreviewModeBanner({ stripeLive, razorpayLive }: { stripeLive: boolean; razorpayLive: boolean }): ReactElement {
  if (stripeLive && razorpayLive) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-border bg-emerald-tint/50 px-4 py-3 text-sm text-ink">
        <span className="font-medium text-emerald">Live Checkout Active</span>
        <span className="text-ink-secondary">Stripe &amp; Razorpay gateways are ready for live payments.</span>
      </div>
    );
  }
  const missing = [!stripeLive ? 'Stripe' : null, !razorpayLive ? 'Razorpay' : null].filter(Boolean).join(' & ');
  return (
    <div role="note" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-border bg-amber-tint/60 px-4 py-3 text-sm text-ink">
      <div>
        <p className="font-semibold text-amber">Local Preview Mode ({missing} keys not configured)</p>
        <p className="text-xs text-ink-secondary">Selecting a plan prepares a safe local preview session with zero live charges.</p>
      </div>
      <span className="rounded-full border border-amber-border bg-surface px-2.5 py-0.5 text-xs font-medium text-amber">Preview Checkout</span>
    </div>
  );
}

function BillingPlanCard({ id, isCurrent, onSelect }: { id: PlanId; isCurrent: boolean; onSelect: (planId: PlanId) => void }): ReactElement {
  const plan = PLANS[id];
  const entry = getCatalogEntry(id);
  const isSub = plan.stripeMode === 'subscription';
  const inrLabel = formatInr(entry?.priceInrPaise, isSub);
  const highlighted = id === 'sprint_30d';
  const btnClass = isCurrent
    ? 'border border-border bg-surface-subtle text-ink-tertiary cursor-default'
    : highlighted
      ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover cursor-pointer'
      : 'border border-border-strong bg-surface-subtle text-ink hover:border-cobalt cursor-pointer';

  return (
    <article className={`flex flex-col justify-between rounded-xl border p-5 text-start ${highlighted ? 'border-cobalt bg-surface shadow-sm' : 'border-border bg-surface'}`}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <h3 className="font-sans text-base font-semibold text-ink">{plan.label}</h3>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${plan.neverAutoRenew ? 'border-emerald-border bg-emerald-tint text-emerald' : 'border-cobalt-border bg-cobalt-tint text-cobalt'}`}>
            {plan.neverAutoRenew ? 'Zero Auto-Renew' : '1-Click Cancel'}
          </span>
        </div>
        <p className="flex items-baseline gap-1">
          <strong className="tabular-telemetry text-2xl font-semibold text-ink"><bdi dir="ltr">{formatUsd(plan.priceUsdCents)}</bdi></strong>
          <span className="text-xs text-ink-tertiary">{isSub ? '/ month' : 'one-time'}</span>
        </p>
        <p className="text-xs text-ink-secondary">{plan.description}</p>
        {inrLabel ? <p className="text-xs font-medium text-cobalt">India PPP: <bdi dir="ltr">{inrLabel}</bdi> via Razorpay</p> : null}
      </div>
      <button type="button" disabled={isCurrent} onClick={() => onSelect(id)} className={`mt-5 inline-flex w-full items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${btnClass}`}>
        {isCurrent ? 'Current plan' : 'Choose plan'}
      </button>
    </article>
  );
}

function GuaranteesGrid({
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

function useBillingEntitlement() {
  const ctx = useOptionalEntitlement();
  const [entitlement, setEntitlement] = useState<EntitlementState | null>(null);
  const load = useCallback(async () => {
    const res = await fetch('/api/v1/billing/entitlement');
    if (res.ok) setEntitlement(((await res.json()) as { entitlement: EntitlementState }).entitlement);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function portalAction(action: 'pause' | 'resume' | 'cancel'): Promise<void> {
    const res = await fetch('/api/v1/billing/portal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      setEntitlement(((await res.json()) as { entitlement: EntitlementState }).entitlement);
      void ctx?.refreshEntitlement();
    }
  }

  return { entitlement, snapshot: ctx?.entitlement ?? null, setEntitlement, portalAction, refreshCtx: ctx?.refreshEntitlement };
}

export function BillingShell({ stripeLive = false, razorpayLive = false }: BillingShellProps): ReactElement {
  const { entitlement, snapshot, setEntitlement, portalAction, refreshCtx } = useBillingEntitlement();
  const [checkoutNotice, setCheckoutNotice] = useState<CheckoutNotice | null>(null);
  const activeEnt = entitlement ?? DEFAULT_ENTITLEMENT;
  const expiry = entitlement && planShowsExpiryBadge(entitlement.planId) ? formatExpiry(entitlement.expiresAt) : null;

  return (
    <div className="space-y-6">
      <PreviewModeBanner stripeLive={stripeLive} razorpayLive={razorpayLive} />
      <div className="rounded-xl border border-border bg-surface p-5">
        <UsageMeter entitlement={activeEnt} snapshot={snapshot} />
        {expiry ? <p className="mt-3 inline-flex items-center rounded-lg border border-emerald-border bg-emerald-tint/60 px-3 py-1.5 text-xs font-medium text-emerald">Expires on {expiry} — Zero Auto-Renew</p> : null}
      </div>
      {checkoutNotice ? (
        <p role="status" className="rounded-xl border border-cobalt-border bg-cobalt-tint/60 px-4 py-3 text-sm text-ink">
          {checkoutNotice.live ? 'Redirecting to checkout: ' : 'Preview checkout prepared: '}
          <strong>{PLANS[checkoutNotice.planId].label}</strong> ({checkoutNotice.mode === 'payment' ? 'one-time payment — never auto-renews' : 'monthly — 1-click cancel'}).
        </p>
      ) : null}
      <section aria-labelledby="billing-plans-heading" className="space-y-3">
        <h2 id="billing-plans-heading" className="font-sans text-lg font-semibold text-ink">Available Plans &amp; Passes</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PURCHASABLE_PLANS.map((id) => <BillingPlanCard key={id} id={id} isCurrent={id === activeEnt.planId} onSelect={(p) => void postCheckout(p).then((n) => n && setCheckoutNotice(n))} />)}
        </div>
      </section>
      <GuaranteesGrid
        entitlement={entitlement}
        onPortalAction={(a) => void portalAction(a)}
        onRequestRefund={async () => {
          const data = await postRefundRequest();
          if (data.entitlement) setEntitlement(data.entitlement);
          void refreshCtx?.();
          return data.message !== undefined ? { outcome: data.outcome, message: data.message } : { outcome: data.outcome };
        }}
      />
    </div>
  );
}
