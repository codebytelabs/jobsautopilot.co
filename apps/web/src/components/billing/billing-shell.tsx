'use client';

import type { ReactElement } from 'react';
import { useState } from 'react';
import { PLANS, planShowsExpiryBadge, type PlanId } from '../../lib/billing/plans';
import {
  BILLING_PLANS,
  formatExpiry,
  postCheckout,
  postRefundRequest,
  useBillingEntitlement,
  useHighlightedPlan,
  type CheckoutNotice,
} from './billing-helpers';
import {
  BillingPlanCard,
  CheckoutNoticeBanner,
  GuaranteesGrid,
  PreviewModeBanner,
} from './billing-plan-card';
import { UsageMeter } from './usage-meter';

export interface BillingShellProps {
  stripeLive?: boolean;
  razorpayLive?: boolean;
}

function PilotAllowanceNote({ isAuthenticated }: { isAuthenticated: boolean }): ReactElement {
  return (
    <p className="mt-2 text-xs text-ink-secondary">
      {isAuthenticated
        ? 'Free Explorer includes 3 combined PDF/DOCX downloads (CV and cover letter) total for the pilot — no monthly reset. Browser Print, preview, and copy stay free. Viewing billing never starts a trial or debits quota.'
        : 'Guest allowance is tracked per browser (3 combined PDF/DOCX downloads total for the pilot; browser Print, preview, and copy stay free). Viewing billing never starts a trial or debits quota.'}
    </p>
  );
}

function PlansGrid({ currentPlanId, highlightedPlan, previewMode, onSelect }: { currentPlanId: PlanId; highlightedPlan: PlanId; previewMode: boolean; onSelect: (planId: PlanId) => void }): ReactElement {
  return (
    <section aria-labelledby="billing-plans-heading" className="space-y-3">
      <h2 id="billing-plans-heading" className="font-sans text-lg font-semibold text-ink">Available Plans &amp; Passes</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {BILLING_PLANS.map((id) => (
          <BillingPlanCard key={id} id={id} isCurrent={id === currentPlanId} highlighted={id === highlightedPlan} previewMode={previewMode} onSelect={onSelect} />
        ))}
      </div>
    </section>
  );
}

export function BillingShell({ stripeLive = false, razorpayLive = false }: BillingShellProps): ReactElement {
  const { entitlement, activeEnt, snapshot, isAuthenticated, setOverride, portalAction, refreshCtx } =
    useBillingEntitlement();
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
        {activeEnt.planId === 'aim_free' ? <PilotAllowanceNote isAuthenticated={isAuthenticated} /> : null}
        {expiry ? (
          <p className="mt-3 inline-flex items-center rounded-lg border border-emerald-border bg-emerald-tint/60 px-3 py-1.5 text-xs font-medium text-emerald">
            Expires on {expiry} — Zero Auto-Renew
          </p>
        ) : null}
      </div>
      <CheckoutNoticeBanner notice={checkoutNotice} />
      <PlansGrid currentPlanId={activeEnt.planId} highlightedPlan={highlightedPlan} previewMode={!stripeLive && !razorpayLive} onSelect={selectPlan} />
      <GuaranteesGrid entitlement={entitlement} onPortalAction={(a) => void portalAction(a)} onRequestRefund={submitRefund} />
    </div>
  );
}
