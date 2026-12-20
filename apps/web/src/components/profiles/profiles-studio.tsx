'use client';

import type { ProfileLoop } from '@ja/core/types';
import { AlertCircle, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { useOptionalEntitlement, type PaywallReason } from '../../lib/billing/entitlement-provider';
import { getPlan } from '../../lib/billing/plans';
import {
  checkWorkspaceQuotaTransition,
  type QuotaCheckSnapshot,
  type QuotaTransitionCode,
  type QuotaTransitionResult,
} from '../../lib/billing/quota-guard';
import { BaseCvEditor } from './base-cv-editor';
import { LoopStudioPanel } from './loop-studio-panel';

type QuotaDenial = Extract<QuotaTransitionResult, { allowed: false }>;

const CODE_TO_PAYWALL_REASON: Record<QuotaTransitionCode, PaywallReason> = {
  ROLE_PROFILE_LIMIT_EXCEEDED: 'profile_limit_exceeded',
  ACTIVE_LOOP_LIMIT_EXCEEDED: 'active_loop_limit',
  AUTOPILOT_TRIAL_EXPIRED: 'autopilot_trial_expired',
};

function QuotaDenialBanner({ denial, onDismiss }: { denial: QuotaDenial; onDismiss: () => void }): ReactElement {
  return (
    <div role="alert" className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber/40 bg-amber-tint/40 p-4 text-xs text-ink">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-ink">{denial.message}</p>
          <p className="text-ink-secondary">
            Code: <code className="font-mono text-ink">{denial.code}</code> · Usage: <bdi dir="ltr" className="tabular-telemetry">{denial.used}/{denial.limit}</bdi>
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Link href="/billing" className="rounded-md border border-border-strong bg-surface px-2.5 py-1 font-medium text-ink hover:border-cobalt">View plans</Link>
        <button type="button" aria-label="Dismiss quota notice" onClick={onDismiss} className="rounded p-1 text-ink-tertiary hover:text-ink">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function useProfilesQuotaSnapshot(): { snapshot: QuotaCheckSnapshot; openPaywall: ((d: QuotaDenial) => void) | null } {
  const entitlementCtx = useOptionalEntitlement();
  const snapshot = useMemo<QuotaCheckSnapshot>(() => {
    if (entitlementCtx) {
      const s = entitlementCtx.snapshot;
      return {
        planId: s.planId,
        roleProfilesLimit: s.roleProfilesLimit,
        activeLoopsLimit: s.activeLoopsLimit,
        trialStartedAt: s.trialStartedAt,
        trialEndsAt: s.trialEndsAt,
      };
    }
    const free = getPlan('aim_free');
    return {
      planId: 'aim_free',
      roleProfilesLimit: free.roleProfilesLimit,
      activeLoopsLimit: free.activeLoopsLimit,
      trialStartedAt: null,
      trialEndsAt: null,
    };
  }, [entitlementCtx]);
  const openPaywall = entitlementCtx
    ? (denial: QuotaDenial): void => {
        entitlementCtx.openPaywall({
          reason: CODE_TO_PAYWALL_REASON[denial.code],
          used: denial.used,
          limit: denial.limit,
          trialEndsAt: snapshot.trialEndsAt,
          sourceAction: 'profiles_studio',
        });
      }
    : null;
  return { snapshot, openPaywall };
}

function ProfilesHeader({
  experiencesCount, skillsCount, loopsCount, profileLimit, activeCount, activeLimit,
}: {
  experiencesCount: number; skillsCount: number; loopsCount: number; profileLimit: number; activeCount: number; activeLimit: number;
}): ReactElement {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">My Profiles &amp; CVs</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Maintain one grounded Base CV and tune how each Role Loop angles your experience.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
        <span className="tabular-telemetry rounded-full border border-border bg-surface px-3 py-1"><bdi dir="ltr">{experiencesCount}</bdi> roles</span>
        <span className="tabular-telemetry rounded-full border border-border bg-surface px-3 py-1"><bdi dir="ltr">{skillsCount}</bdi> verified skills</span>
        <span className="tabular-telemetry rounded-full border border-border bg-surface px-3 py-1"><bdi dir="ltr">{loopsCount}/{profileLimit}</bdi> saved profiles</span>
        <span className="tabular-telemetry rounded-full border border-border bg-emerald-tint px-3 py-1 text-emerald"><bdi dir="ltr">{activeCount}/{activeLimit}</bdi> active loops</span>
      </div>
    </header>
  );
}

export function ProfilesStudio(): ReactElement {
  const { state, updateBaseCv, updateLoop, createLoop } = useAutopilot();
  const { snapshot, openPaywall } = useProfilesQuotaSnapshot();
  const [denial, setDenial] = useState<QuotaDenial | null>(null);
  const activeCount = state.loops.filter((l) => l.isActive).length;

  const reject = (result: QuotaDenial): false => { setDenial(result); openPaywall?.(result); return false; };
  const handleUpdateLoop = (loopId: string, patch: Partial<ProfileLoop>): boolean => {
    if (patch.isActive === true) {
      const before = { loops: state.loops.map((l) => ({ id: l.id, isActive: l.isActive })), masterAutopilotEnabled: state.settings.masterAutopilotEnabled };
      const after = { loops: state.loops.map((l) => ({ id: l.id, isActive: l.id === loopId ? true : l.isActive })), masterAutopilotEnabled: state.settings.masterAutopilotEnabled };
      const check = checkWorkspaceQuotaTransition({ before, after, snapshot });
      if (!check.allowed) return reject(check);
    }
    setDenial(null);
    updateLoop(loopId, patch);
    return true;
  };
  const handleCreateLoop = (input: Omit<ProfileLoop, 'id' | 'stats'>): ProfileLoop | null => {
    const before = { loops: state.loops.map((l) => ({ id: l.id, isActive: l.isActive })), masterAutopilotEnabled: state.settings.masterAutopilotEnabled };
    const after = { loops: [...before.loops, { id: '__pending_loop__', isActive: input.isActive }], masterAutopilotEnabled: state.settings.masterAutopilotEnabled };
    const check = checkWorkspaceQuotaTransition({ before, after, snapshot });
    if (!check.allowed) { reject(check); return null; }
    setDenial(null);
    return createLoop(input);
  };

  return (
    <div className="space-y-6">
      <ProfilesHeader experiencesCount={state.baseCv.experiences.length} skillsCount={state.baseCv.skills.length} loopsCount={state.loops.length} profileLimit={snapshot.roleProfilesLimit} activeCount={activeCount} activeLimit={snapshot.activeLoopsLimit} />
      {denial ? <QuotaDenialBanner denial={denial} onDismiss={() => setDenial(null)} /> : null}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5"><BaseCvEditor baseCv={state.baseCv} onUpdate={updateBaseCv} /></div>
        <div className="lg:col-span-7"><LoopStudioPanel baseCv={state.baseCv} loops={state.loops} jobs={state.jobs} profileLimit={snapshot.roleProfilesLimit} activeLimit={snapshot.activeLoopsLimit} onUpdateLoop={handleUpdateLoop} onCreateLoop={handleCreateLoop} /></div>
      </div>
    </div>
  );
}
