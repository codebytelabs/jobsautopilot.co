'use client';

import type { ReactElement } from 'react';
import type { EntitlementSnapshot } from '../../lib/billing/entitlement-types';
import type { EntitlementState } from '../../lib/billing/entitlements';
import { getPlan } from '../../lib/billing/plans';

export interface UsageMeterProps {
  entitlement: EntitlementState;
  snapshot?: EntitlementSnapshot | null | undefined;
}

export function UsageMeter({ entitlement, snapshot }: UsageMeterProps): ReactElement {
  const plan = getPlan(entitlement.planId);
  const used = snapshot?.downloadsUsed ?? entitlement.downloadsUsed ?? entitlement.tailoredCvsUsed;
  const limit = snapshot?.downloadsLimit ?? entitlement.downloadsLimit ?? plan.downloadsLimit;
  const remaining = Math.max(0, limit - used);
  const ratio = limit > 0 ? Math.min(used / limit, 1) : 0;
  const profilesUsed = snapshot?.roleProfilesUsed ?? 0;
  const profilesLimit = snapshot?.roleProfilesLimit ?? entitlement.roleProfilesLimit ?? plan.roleProfilesLimit;
  const trialDays = snapshot?.trialDaysRemaining ?? plan.autopilotTrialDays;

  const remainingLabel = entitlement.planId === 'aim_free' ? 'free exports left' : 'exports left';
  return (
    <section aria-label="Plan export and profile usage" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-sans text-sm font-semibold text-ink">Document Exports &amp; Quotas</h2>
          <p className="text-xs text-ink-secondary">
            <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">{used} of {limit}</bdi> used · <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">{remaining}</bdi> {remainingLabel} on <strong>{plan.label}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          <span className="tabular-telemetry rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-ink-secondary"><bdi dir="ltr">{remaining}/{limit}</bdi> {remainingLabel}</span>
          <span className="tabular-telemetry rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-ink-secondary">Profiles <bdi dir="ltr">{profilesUsed}/{profilesLimit}</bdi></span>
          {trialDays !== null ? <span className="tabular-telemetry rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-cobalt">Autopilot Trial: <bdi dir="ltr">{trialDays}d</bdi> left</span> : null}
        </div>
      </div>
      <div role="meter" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit} aria-label="Document export quota" className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
        <div className="h-full rounded-full bg-cobalt-btn transition-[width]" style={{ width: `${ratio * 100}%` }} />
      </div>
    </section>
  );
}
