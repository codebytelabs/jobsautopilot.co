'use client';

import type { ReactElement } from 'react';
import { PLANS, type PlanId } from '../../lib/billing/plans';

type PricingCardsProps = {
  currentPlanId: PlanId;
  previewMode?: boolean;
  onSelect?: (planId: PlanId) => void;
};

function formatUsd(cents: number): string {
  if (cents === 0) return '$0';
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export function PricingCards({ currentPlanId, previewMode = true, onSelect }: PricingCardsProps): ReactElement {
  const purchasable: PlanId[] = ['sprint_30d', 'pass_90d', 'pro_monthly', 'career_radar'];
  return (
    <div
      className="billing-pricing"
      style={{
        display: 'grid',
        gap: 'var(--space-4, 1rem)',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 16rem), 1fr))',
      }}
    >
      {purchasable.map((id) => (
        <PlanCard key={id} id={id} isCurrent={id === currentPlanId} previewMode={previewMode} onSelect={onSelect} />
      ))}
    </div>
  );
}

function formatExportQuota(planId: PlanId): string {
  const plan = PLANS[planId];
  return plan.stripeMode === 'subscription' ? `${plan.downloadsLimit} exports/mo` : `${plan.downloadsLimit} exports`;
}

type PlanCardProps = {
  id: PlanId;
  isCurrent: boolean;
  previewMode: boolean;
  onSelect: ((planId: PlanId) => void) | undefined;
};

function PlanCard({ id, isCurrent, previewMode, onSelect }: PlanCardProps): ReactElement {
  const plan = PLANS[id];
  const indiaNote = id === 'sprint_30d' ? 'India: ₹1,299 one-time via Razorpay.' : null;
  const cadence = plan.stripeMode === 'subscription' ? ' / month' : plan.durationDays ? ' one-time' : '';
  return (
    <article
      style={{
        border: '1px solid var(--border, #2a2a2a)',
        borderRadius: 'var(--radius-md, 0.5rem)',
        paddingBlock: 'var(--space-4, 1rem)',
        paddingInline: 'var(--space-4, 1rem)',
      }}
    >
      <h2 style={{ marginBlockEnd: 'var(--space-2, 0.5rem)', fontSize: '1.125rem' }}>{plan.label}</h2>
      <p style={{ marginBlockEnd: 'var(--space-2, 0.5rem)' }}>
        <strong>{formatUsd(plan.priceUsdCents)}</strong>
        {cadence}
      </p>
      <p style={{ marginBlockEnd: 'var(--space-2, 0.5rem)', fontSize: '0.8125rem', fontWeight: 600 }}>
        {formatExportQuota(id)}
      </p>
      <p style={{ marginBlockEnd: 'var(--space-3, 0.75rem)', fontSize: '0.875rem' }}>{plan.description}</p>
      {indiaNote ? <p style={{ fontSize: '0.8125rem', marginBlockEnd: 'var(--space-3, 0.75rem)' }}>{indiaNote}</p> : null}
      {plan.neverAutoRenew ? <p style={{ fontSize: '0.8125rem', marginBlockEnd: 'var(--space-3, 0.75rem)' }}>No auto-renewal.</p> : null}
      {previewMode ? (
        <p style={{ fontSize: '0.75rem', marginBlockEnd: 'var(--space-2, 0.5rem)' }}>Closed Beta (preview, no charge)</p>
      ) : null}
      <button type="button" disabled={isCurrent} onClick={() => onSelect?.(id)} style={{ inlineSize: '100%', paddingBlock: '0.5rem', paddingInline: '0.75rem', cursor: isCurrent ? 'default' : 'pointer' }}>
        {isCurrent ? 'Current plan' : previewMode ? 'Preview plan (no charge)' : 'Choose plan'}
      </button>
    </article>
  );
}