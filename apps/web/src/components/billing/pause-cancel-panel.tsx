'use client';

import type { ReactElement } from 'react';
import type { EntitlementState } from '../../lib/billing/entitlements';
import { getPlan } from '../../lib/billing/plans';

type PauseCancelPanelProps = {
  entitlement: EntitlementState;
  onPause?: () => void;
  onResume?: () => void;
  onCancel?: () => void;
};

export function PauseCancelPanel({
  entitlement,
  onPause,
  onResume,
  onCancel,
}: PauseCancelPanelProps): ReactElement | null {
  const plan = getPlan(entitlement.planId);
  if (plan.stripeMode !== 'subscription' || !entitlement.subscriptionId) {
    return null;
  }
  return (
    <section style={{ marginBlockEnd: 'var(--space-4, 1rem)' }}>
      <h2 style={{ fontSize: '1rem', marginBlockEnd: 'var(--space-2, 0.5rem)' }}>
        Subscription controls
      </h2>
      <p style={{ marginBlockEnd: 'var(--space-3, 0.75rem)', fontSize: '0.875rem' }}>
        Pause or cancel in one step. No retention flow.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2, 0.5rem)' }}>
        {entitlement.paused ? (
          <button type="button" onClick={onResume}>
            Resume subscription
          </button>
        ) : (
          <button type="button" onClick={onPause}>
            Pause subscription
          </button>
        )}
        <button type="button" onClick={onCancel}>
          Cancel subscription
        </button>
      </div>
    </section>
  );
}