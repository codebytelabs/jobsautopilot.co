'use client';

import type { ReactElement } from 'react';
import type { EntitlementState } from '../../lib/billing/entitlements';
import { getPlan } from '../../lib/billing/plans';

type UsageMeterProps = {
  entitlement: EntitlementState;
};

export function UsageMeter({ entitlement }: UsageMeterProps): ReactElement {
  const plan = getPlan(entitlement.planId);
  const used = entitlement.tailoredCvsUsed;
  const limit = entitlement.tailoredCvsLimit;
  const ratio = limit > 0 ? Math.min(used / limit, 1) : 0;
  return (
    <section aria-label="Tailored CV usage" style={{ marginBlockEnd: 'var(--space-4, 1rem)' }}>
      <h2 style={{ fontSize: '1rem', marginBlockEnd: 'var(--space-2, 0.5rem)' }}>
        Tailored CVs this period
      </h2>
      <p style={{ marginBlockEnd: 'var(--space-2, 0.5rem)' }}>
        {used} of {limit} used on <strong>{plan.label}</strong>
      </p>
      <div
        role="meter"
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={limit}
        style={{
          blockSize: '0.5rem',
          borderRadius: 'var(--radius-sm, 0.25rem)',
          background: 'var(--surface-muted, #1a1a1a)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            blockSize: '100%',
            inlineSize: `${ratio * 100}%`,
            background: 'var(--accent, #3d8f6e)',
          }}
        />
      </div>
    </section>
  );
}