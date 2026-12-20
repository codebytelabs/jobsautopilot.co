'use client';

import { useEffect, useMemo, useState } from 'react';
import { readLocalWorkspaceState } from '../../lib/autopilot/cloud-sync';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import type { EntitlementSnapshot } from '../../lib/billing/entitlement-types';
import type { EntitlementState } from '../../lib/billing/entitlements';
import { getPlan, isPlanId, type PlanDefinition, type PlanId } from '../../lib/billing/plans';

export interface CheckoutNotice {
  mode: string | null;
  live: boolean;
  planId: PlanId;
}

export interface GuestQuotaPayload {
  authenticated?: boolean;
  entitlement?: EntitlementSnapshot;
  guest?: { downloadsUsed: number; downloadsLimit: number; downloadsRemaining: number; scope?: string };
  downloadsUsed?: number;
  downloadsLimit?: number;
  downloadsRemaining?: number;
}

export const BILLING_PLANS: readonly PlanId[] = [
  'aim_free',
  'starter_monthly',
  'sprint_30d',
  'pass_90d',
  'pro_monthly',
];

export function buildGuestFallbackSnapshot(data?: GuestQuotaPayload | null): EntitlementSnapshot {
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

export function snapshotToEntitlementState(snap: EntitlementSnapshot): EntitlementState {
  return {
    userId: snap.userId, planId: snap.planId, active: snap.active, expiresAt: snap.expiresAt,
    purchasedAt: snap.purchasedAt, tailoredCvsUsed: snap.tailoredCvsUsed, tailoredCvsLimit: snap.tailoredCvsLimit,
    provider: snap.provider, subscriptionId: snap.subscriptionId, paused: snap.paused,
    downloadsUsed: snap.downloadsUsed, downloadsLimit: snap.downloadsLimit,
    roleProfilesLimit: snap.roleProfilesLimit, activeLoopsLimit: snap.activeLoopsLimit,
    trialStartedAt: snap.trialStartedAt, trialEndsAt: snap.trialEndsAt,
  };
}

export function formatExpiry(iso: string | null): string | null {
  return iso ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso)) : null;
}

export function formatUsd(cents: number): string {
  return cents === 0 ? '$0' : `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export function formatInr(paise: number | null | undefined, isMonthly: boolean): string | null {
  if (!paise) return null;
  const rupees = Math.round(paise / 100).toLocaleString('en-IN');
  return isMonthly ? `\u20b9${rupees}/mo` : `\u20b9${rupees}`;
}

export function formatExportQuota(plan: PlanDefinition): string {
  return plan.stripeMode === 'subscription' ? `${plan.downloadsLimit} exports/mo` : `${plan.downloadsLimit} exports`;
}

export async function postRefundRequest(): Promise<{
  outcome: 'refund' | 'ticket';
  message?: string;
  entitlement?: EntitlementState;
}> {
  const res = await fetch('/api/v1/billing/refund-request', { method: 'POST' });
  return (await res.json()) as { outcome: 'refund' | 'ticket'; message?: string; entitlement?: EntitlementState };
}

export async function postCheckout(planId: PlanId): Promise<CheckoutNotice | null> {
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

export function useStandaloneQuota(enabled: boolean): { snapshot: EntitlementSnapshot | null; authenticated: boolean } {
  const [state, setState] = useState<{ snapshot: EntitlementSnapshot | null; authenticated: boolean }>({
    snapshot: null,
    authenticated: false,
  });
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

export interface BillingEntitlementHandle {
  entitlement: EntitlementState | null;
  activeEnt: EntitlementState;
  snapshot: EntitlementSnapshot;
  isAuthenticated: boolean;
  setOverride: (next: EntitlementState | null) => void;
  portalAction: (action: 'pause' | 'resume' | 'cancel') => Promise<void>;
  refreshCtx: (() => Promise<void>) | undefined;
}

export function useBillingEntitlement(): BillingEntitlementHandle {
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
    localLoopsCount === null
      ? baseSnapshot
      : { ...baseSnapshot, roleProfilesUsed: Math.max(baseSnapshot.roleProfilesUsed, localLoopsCount) }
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

export function useHighlightedPlan(): PlanId {
  const [highlighted, setHighlighted] = useState<PlanId>('sprint_30d');
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('plan');
    if (param && isPlanId(param) && param !== 'aim_free') setHighlighted(param);
  }, []);
  return highlighted;
}
