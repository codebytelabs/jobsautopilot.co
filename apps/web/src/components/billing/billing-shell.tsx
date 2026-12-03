'use client';

import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';
import type { EntitlementState } from '../../lib/billing/entitlements';
import { planShowsExpiryBadge, type PlanId } from '../../lib/billing/plans';
import { PauseCancelPanel } from './pause-cancel-panel';
import { PricingCards } from './pricing-cards';
import { RefundRequestDialog } from './refund-request-dialog';
import { UsageMeter } from './usage-meter';

function formatExpiry(iso: string | null): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso));
}

export function BillingShell(): ReactElement {
  const [entitlement, setEntitlement] = useState<EntitlementState | null>(null);
  const [checkoutMode, setCheckoutMode] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/v1/billing/entitlement');
    if (!res.ok) return;
    const data = (await res.json()) as { entitlement: EntitlementState };
    setEntitlement(data.entitlement);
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
      const data = (await res.json()) as { entitlement: EntitlementState };
      setEntitlement(data.entitlement);
    }
  }

  return (
    <MotionShell>
      <BillingShellBody
        entitlement={entitlement}
        checkoutMode={checkoutMode}
        onPortalAction={(a) => void portalAction(a)}
        onRequestRefund={() => requestRefundRequest(setEntitlement)}
        onSelectPlan={(planId) => void requestCheckout(planId).then((mode) => setCheckoutMode(mode))}
      />
    </MotionShell>
  );
}

async function requestRefundRequest(
  setEntitlement: (next: EntitlementState) => void,
): Promise<{ outcome: 'refund' | 'ticket'; message?: string }> {
  const res = await fetch('/api/v1/billing/refund-request', { method: 'POST' });
  const data = (await res.json()) as {
    outcome: 'refund' | 'ticket';
    message?: string;
    entitlement?: EntitlementState;
  };
  if (data.entitlement) setEntitlement(data.entitlement);
  return data.message !== undefined ? { outcome: data.outcome, message: data.message } : { outcome: data.outcome };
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

function BillingShellBody(props: {
  entitlement: EntitlementState | null;
  checkoutMode: string | null;
  onPortalAction: (action: 'pause' | 'resume' | 'cancel') => void;
  onRequestRefund: () => Promise<{ outcome: 'refund' | 'ticket'; message?: string }>;
  onSelectPlan: (planId: PlanId) => void;
}): ReactElement {
  const showExpiry = props.entitlement && planShowsExpiryBadge(props.entitlement.planId) && props.entitlement.expiresAt;
  return (
    <>
      <UsageMeter entitlement={props.entitlement ?? DEFAULT_ENTITLEMENT} />
      {props.checkoutMode ? (
        <p>
          {props.checkoutMode === 'payment'
            ? 'Checkout prepared as a one-time payment. It will not auto-renew.'
            : 'Checkout prepared as a subscription. Pause or cancel in one step.'}
        </p>
      ) : null}
      {showExpiry ? <ExpiryNotice iso={props.entitlement!.expiresAt} /> : null}
      {props.entitlement ? (
        <PauseCancelPanel
          entitlement={props.entitlement}
          onPause={() => props.onPortalAction('pause')}
          onResume={() => props.onPortalAction('resume')}
          onCancel={() => props.onPortalAction('cancel')}
        />
      ) : null}
      <RefundRequestDialog onSubmit={props.onRequestRefund} />
      <PricingCards currentPlanId={(props.entitlement?.planId ?? 'aim_free') as PlanId} onSelect={props.onSelectPlan} />
    </>
  );
}

function ExpiryNotice({ iso }: { iso: string | null }): ReactElement {
  return (
    <p
      style={{
        marginBlockEnd: 'var(--space-4, 1rem)',
        paddingBlock: 'var(--space-2, 0.5rem)',
        paddingInline: 'var(--space-3, 0.75rem)',
        border: '1px solid var(--border, #2a2a2a)',
        borderRadius: 'var(--radius-md, 0.5rem)',
      }}
    >
      Expires on {formatExpiry(iso)} — will NOT auto-renew
    </p>
  );
}

async function requestCheckout(planId: PlanId): Promise<string | null> {
  const res = await fetch('/api/v1/billing/checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ plan_id: planId, provider: 'stripe' }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { session?: { mode?: string } };
  return data.session?.mode ?? null;
}

function MotionShell({ children }: { children: React.ReactNode }): ReactElement {
  return <div>{children}</div>;
}