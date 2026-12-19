'use client';

import type { ReactElement } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { readLocalWorkspaceState } from '../../lib/autopilot/cloud-sync';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import type { EntitlementSnapshot } from '../../lib/billing/entitlement-types';
import type { EntitlementState } from '../../lib/billing/entitlements';
import { getCatalogEntry } from '../../lib/billing/plan-catalog';
import { getPlan, isPlanId, PLANS, planShowsExpiryBadge, type PlanDefinition, type PlanId } from '../../lib/billing/plans';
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

interface GuestQuotaPayload {
  authenticated?: boolean;
  entitlement?: EntitlementSnapshot;
  guest?: { downloadsUsed: number; downloadsLimit: number; downloadsRemaining: number };
  downloadsUsed?: number;
  downloadsLimit?: number;
  downloadsRemaining?: number;
}

const BILLING_PLANS: readonly PlanId[] = ['aim_free', 'starter_monthly', 'sprint_30d', 'pass_90d', 'pro_monthly'];

function buildGuestFallbackSnapshot(data?: GuestQuotaPayload | null): EntitlementSnapshot {
  const free = getPlan('aim_free');
  const used = data?.guest?.downloadsUsed ?? data?.downloadsUsed ?? 0;
  const limit = data?.guest?.downloadsLimit ?? data?.downloadsLimit ?? free.downloadsLimit;
  const remaining = data?.guest?.downloadsRemaining ?? data?.downloadsRemaining ?? Math.max(0, limit - used);
  return {
    userId: '', plan: 'aim_free', planId: 'aim_free', active: true, expiresAt: null, purchasedAt: null,
    autoRenew: false, paused: false, provider: null, subscriptionId: null,
    downloadsUsed: used, downloadsLimit: limit, downloadsRemaining: remaining,
    roleProfilesUsed: 0, roleProfilesLimit: free.roleProfilesLimit, activeLoopsLimit: free.activeLoopsLimit,
    trialStartedAt: null, trialEndsAt: null, trialDaysRemaining: free.autopilotTrialDays,
    aiNormalizeUsed: 0, aiNormalizeLimit: free.aiNormalizeLimit, aiNormalizeRemaining: free.aiNormalizeLimit,
    aiPolishUsed: 0, aiPolishLimit: free.aiPolishLimit, aiPolishRemaining: free.aiPolishLimit,
    tailoredCvsUsed: used, tailoredCvsLimit: limit,
  };
}

function snapshotToEntitlementState(snap: EntitlementSnapshot): EntitlementState {
  return {
    userId: snap.userId, planId: snap.planId, active: snap.active, expiresAt: snap.expiresAt,
    purchasedAt: snap.purchasedAt, tailoredCvsUsed: snap.tailoredCvsUsed, tailoredCvsLimit: snap.tailoredCvsLimit,
    provider: snap.provider, subscriptionId: snap.subscriptionId, paused: snap.paused,
    downloadsUsed: snap.downloadsUsed, downloadsLimit: snap.downloadsLimit,
    roleProfilesLimit: snap.roleProfilesLimit, activeLoopsLimit: snap.activeLoopsLimit,
    trialStartedAt: snap.trialStartedAt, trialEndsAt: snap.trialEndsAt,
  };
}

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

function formatExportQuota(plan: PlanDefinition): string {
  return plan.stripeMode === 'subscription' ? `${plan.downloadsLimit} exports/mo` : `${plan.downloadsLimit} exports`;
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
  return (
    <div role="note" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-border bg-amber-tint/60 px-4 py-3 text-sm text-ink">
      <div>
        <p className="font-semibold text-amber">Closed Beta — Free Explorer exports are live now. Paid Sprint &amp; Pro checkout activates at public launch.</p>
        <p className="text-xs text-ink-secondary">Selecting a plan previews your pass selection with zero live charges during Closed Beta.</p>
      </div>
      <span className="rounded-full border border-amber-border bg-surface px-2.5 py-0.5 text-xs font-medium text-amber">Closed Beta</span>
    </div>
  );
}

function resolveCardCtaLabel(id: PlanId, isCurrent: boolean): string {
  if (isCurrent) return 'Current plan';
  if (id === 'aim_free') return 'Included free';
  return 'Choose plan';
}

function resolveCardTone(disabled: boolean, highlighted: boolean): string {
  if (disabled) return 'border border-border bg-surface-subtle text-ink-tertiary cursor-default';
  if (highlighted) return 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover cursor-pointer';
  return 'border border-border-strong bg-surface-subtle text-ink hover:border-cobalt cursor-pointer';
}

function BillingPlanCard({
  id,
  isCurrent,
  highlighted,
  onSelect,
}: {
  id: PlanId;
  isCurrent: boolean;
  highlighted: boolean;
  onSelect: (planId: PlanId) => void;
}): ReactElement {
  const plan = PLANS[id];
  const isSub = plan.stripeMode === 'subscription';
  const inrLabel = formatInr(getCatalogEntry(id)?.priceInrPaise, isSub);
  const disabled = isCurrent || id === 'aim_free';
  const badgeText = id === 'aim_free' ? 'Free Forever' : plan.neverAutoRenew ? 'Zero Auto-Renew' : '1-Click Cancel';

  return (
    <article className={`flex flex-col justify-between rounded-xl border p-5 text-start ${highlighted ? 'border-cobalt bg-surface shadow-sm' : 'border-border bg-surface'}`}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <h3 className="font-sans text-base font-semibold text-ink">{plan.label}</h3>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${plan.neverAutoRenew ? 'border-emerald-border bg-emerald-tint text-emerald' : 'border-cobalt-border bg-cobalt-tint text-cobalt'}`}>
            {badgeText}
          </span>
        </div>
        <p className="flex items-baseline gap-1">
          <strong className="tabular-telemetry text-2xl font-semibold text-ink"><bdi dir="ltr">{formatUsd(plan.priceUsdCents)}</bdi></strong>
          <span className="text-xs text-ink-tertiary">{isSub ? '/ month' : plan.durationDays ? 'one-time' : 'forever'}</span>
        </p>
        <p className="tabular-telemetry text-xs font-semibold text-ink">{formatExportQuota(plan)}</p>
        <p className="text-xs text-ink-secondary">{plan.description}</p>
        {inrLabel ? <p className="text-xs font-medium text-cobalt">India PPP: <bdi dir="ltr">{inrLabel}</bdi> via Razorpay</p> : null}
      </div>
      <button type="button" disabled={disabled} onClick={() => onSelect(id)} className={`mt-5 inline-flex w-full items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${resolveCardTone(disabled, highlighted)}`}>
        {resolveCardCtaLabel(id, isCurrent)}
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

function useStandaloneQuota(enabled: boolean): { snapshot: EntitlementSnapshot | null; authenticated: boolean } {
  const [state, setState] = useState<{ snapshot: EntitlementSnapshot | null; authenticated: boolean }>({ snapshot: null, authenticated: false });
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void fetch('/api/public/guest-quota', { cache: 'no-store' })
      .then(async (res) => (res.ok ? ((await res.json()) as GuestQuotaPayload) : null))
      .then((data) => {
        if (!active || !data) return;
        const snapshot = data.authenticated && data.entitlement ? data.entitlement : buildGuestFallbackSnapshot(data);
        setState({ snapshot, authenticated: Boolean(data.authenticated && data.entitlement) });
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [enabled]);
  return state;
}

function useBillingEntitlement() {
  const ctx = useOptionalEntitlement();
  const standalone = useStandaloneQuota(ctx === null);
  const [override, setOverride] = useState<EntitlementState | null>(null);
  const [localLoopsCount, setLocalLoopsCount] = useState<number | null>(null);

  useEffect(() => {
    setLocalLoopsCount(readLocalWorkspaceState()?.loops.length ?? null);
  }, []);

  const baseSnapshot = ctx ? ctx.snapshot : (standalone.snapshot ?? buildGuestFallbackSnapshot());
  const isAuthenticated = ctx ? ctx.isAuthenticated : standalone.authenticated;
  const snapshot = useMemo<EntitlementSnapshot>(() => (
    localLoopsCount === null ? baseSnapshot : { ...baseSnapshot, roleProfilesUsed: Math.max(baseSnapshot.roleProfilesUsed, localLoopsCount) }
  ), [baseSnapshot, localLoopsCount]);
  const entitlement = override ?? (isAuthenticated ? snapshotToEntitlementState(snapshot) : null);
  const activeEnt = entitlement ?? snapshotToEntitlementState(snapshot);

  async function portalAction(action: 'pause' | 'resume' | 'cancel'): Promise<void> {
    const res = await fetch('/api/v1/billing/portal', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }),
    });
    if (res.ok) {
      setOverride(((await res.json()) as { entitlement: EntitlementState }).entitlement);
      void ctx?.refreshEntitlement();
    }
  }

  return { entitlement, activeEnt, snapshot, isAuthenticated, setOverride, portalAction, refreshCtx: ctx?.refreshEntitlement };
}

function useHighlightedPlan(): PlanId {
  const [highlighted, setHighlighted] = useState<PlanId>('sprint_30d');
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('plan');
    if (param && isPlanId(param) && param !== 'aim_free') setHighlighted(param);
  }, []);
  return highlighted;
}

function CheckoutNoticeBanner({ notice }: { notice: CheckoutNotice | null }): ReactElement | null {
  if (!notice) return null;
  const cadence = notice.mode === 'payment' ? 'one-time payment — never auto-renews' : 'monthly — 1-click cancel';
  return (
    <p role="status" className="rounded-xl border border-cobalt-border bg-cobalt-tint/60 px-4 py-3 text-sm text-ink">
      {notice.live ? 'Redirecting to checkout: ' : 'Preview checkout prepared: '}
      <strong>{PLANS[notice.planId].label}</strong> ({cadence}).
    </p>
  );
}

export function BillingShell({ stripeLive = false, razorpayLive = false }: BillingShellProps): ReactElement {
  const { entitlement, activeEnt, snapshot, isAuthenticated, setOverride, portalAction, refreshCtx } = useBillingEntitlement();
  const highlightedPlan = useHighlightedPlan();
  const [checkoutNotice, setCheckoutNotice] = useState<CheckoutNotice | null>(null);
  const expiry = entitlement && planShowsExpiryBadge(entitlement.planId) ? formatExpiry(entitlement.expiresAt) : null;

  function selectPlan(planId: PlanId): void {
    if (!isAuthenticated && !stripeLive && !razorpayLive) {
      setCheckoutNotice({ mode: PLANS[planId].stripeMode, live: false, planId });
      return;
    }
    void postCheckout(planId).then((notice) => notice && setCheckoutNotice(notice));
  }

  async function submitRefund(): Promise<{ outcome: 'refund' | 'ticket'; message?: string }> {
    const data = await postRefundRequest();
    if (data.entitlement) setOverride(data.entitlement);
    void refreshCtx?.();
    return data.message !== undefined ? { outcome: data.outcome, message: data.message } : { outcome: data.outcome };
  }

  return (
    <div className="space-y-6">
      <PreviewModeBanner stripeLive={stripeLive} razorpayLive={razorpayLive} />
      <div className="rounded-xl border border-border bg-surface p-5">
        <UsageMeter entitlement={activeEnt} snapshot={snapshot} />
        {expiry ? <p className="mt-3 inline-flex items-center rounded-lg border border-emerald-border bg-emerald-tint/60 px-3 py-1.5 text-xs font-medium text-emerald">Expires on {expiry} — Zero Auto-Renew</p> : null}
      </div>
      <CheckoutNoticeBanner notice={checkoutNotice} />
      <section aria-labelledby="billing-plans-heading" className="space-y-3">
        <h2 id="billing-plans-heading" className="font-sans text-lg font-semibold text-ink">Available Plans &amp; Passes</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {BILLING_PLANS.map((id) => <BillingPlanCard key={id} id={id} isCurrent={id === activeEnt.planId} highlighted={id === highlightedPlan} onSelect={selectPlan} />)}
        </div>
      </section>
      <GuaranteesGrid entitlement={entitlement} onPortalAction={(a) => void portalAction(a)} onRequestRefund={submitRefund} />
    </div>
  );
}
