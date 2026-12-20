'use client';

import { CheckCircle2, Play, Power, X } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import { GuidedApplyDrawerHost } from '../applied/guided-apply-drawer';
import { CommandPalette } from './command-palette';
import { DensityToggle } from './density-toggle';
import { ExtensionStatusPill } from './extension-status-pill';
import { NewLoopModal } from './new-loop-modal';
import { ThemeToggle } from './theme-toggle';

function MasterAutopilotButton(props: { enabled: boolean; activeLoopsCount: number; dailyCap: number; onToggle: () => void }): ReactElement {
  const pillStyle = props.enabled
    ? 'border-emerald/30 bg-emerald-tint text-emerald'
    : 'border-border bg-surface-subtle text-ink-secondary hover:text-ink';
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button type="button" onClick={props.onToggle} aria-pressed={props.enabled} className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt 2xl:h-9 2xl:px-3 ${pillStyle}`}>
        <Power className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{props.enabled ? 'Autopilot ON' : 'Autopilot Paused'}</span>
      </button>
      <span className="hidden whitespace-nowrap text-xs text-ink-secondary 2xl:inline">
        <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">{props.activeLoopsCount}</bdi> Active · Cap <bdi dir="ltr" className="tabular-telemetry font-medium text-ink">{props.dailyCap}</bdi>
      </span>
    </div>
  );
}

function QuotaUsagePills(props: {
  exportsRemaining: number; exportsLimit: number; isFreePlan: boolean;
  profilesCount: number; profilesLimit: number; trialDaysRemaining: number | null;
}): ReactElement {
  const pill = 'tabular-telemetry shrink-0 whitespace-nowrap rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-cobalt-border hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt';
  return (
    <Link href="/billing" title="View plan usage and billing" className="flex min-w-0 shrink-0 items-center gap-1.5">
      <span className={pill}>
        <bdi dir="ltr">{props.exportsRemaining}/{props.exportsLimit}</bdi>{' '}
        {props.isFreePlan ? 'free exports' : 'exports'}
        <span className="hidden 2xl:inline"> left</span>
      </span>
      <span className={pill}>
        Profiles <bdi dir="ltr">{props.profilesCount}/{props.profilesLimit}</bdi>
      </span>
      {props.trialDaysRemaining !== null ? (
        <span className="tabular-telemetry hidden shrink-0 whitespace-nowrap rounded-full border border-cobalt-border bg-cobalt-tint px-2 py-0.5 text-[11px] font-medium text-cobalt 2xl:inline-flex">
          Trial <bdi dir="ltr">{props.trialDaysRemaining}d</bdi> left
        </span>
      ) : null}
    </Link>
  );
}

function TopbarActions(props: { onRunCycle: () => void; onOpenNewLoop: () => void }): ReactElement {
  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1 xl:gap-1.5 2xl:flex-nowrap">
      <CommandPalette onRunCycle={props.onRunCycle} className="h-8 px-2 2xl:h-9 2xl:px-2.5" />
      <ExtensionStatusPill />
      <div className="hidden 2xl:block">
        <DensityToggle />
      </div>
      <button type="button" onClick={props.onRunCycle} className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-cobalt-btn px-2.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt 2xl:h-9 2xl:px-3">
        <Play className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Run <span className="sr-only 2xl:not-sr-only">Autopilot </span>Cycle</span>
      </button>
      <button type="button" onClick={props.onOpenNewLoop} className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt 2xl:h-9">
        <span>+ New Loop</span>
      </button>
      <ThemeToggle />
    </div>
  );
}

function CycleFeedbackBanner(props: { message: string; onDismiss: () => void }): ReactElement {
  return (
    <div role="status" aria-live="polite" className="flex items-center justify-between gap-3 border-t border-border bg-emerald-tint px-4 py-2 text-xs font-medium text-emerald md:px-6">
      <span className="flex items-center gap-2"><CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" /><span>{props.message}</span></span>
      <button type="button" onClick={props.onDismiss} aria-label="Dismiss cycle status banner" className="rounded p-1 text-emerald transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function useTopbarActions(profilesCount: number, activeLoopsCount: number) {
  const { runAutopilotCycle } = useAutopilot();
  const entitlement = useOptionalEntitlement();
  const [isLoopModalOpen, setIsLoopModalOpen] = useState(false);
  const snap = entitlement?.snapshot;
  const profilesLimit = snap?.roleProfilesLimit ?? 2;
  const activeLoopsLimit = snap?.activeLoopsLimit ?? 1;
  const trialDays = snap ? snap.trialDaysRemaining : 7;

  const onOpenNewLoop = (): void => {
    if (profilesCount >= profilesLimit) {
      if (entitlement) {
        entitlement.openPaywall({ reason: 'profile_limit_exceeded', used: profilesCount, limit: profilesLimit });
      } else {
        window.dispatchEvent(new CustomEvent('ja:quota-blocked', { detail: { reason: 'profile_limit_exceeded', used: profilesCount, limit: profilesLimit } }));
      }
      return;
    }
    setIsLoopModalOpen(true);
  };
  const onRunCycle = (): void => {
    if (entitlement?.isAuthenticated && trialDays === 0) { entitlement.openPaywall({ reason: 'autopilot_trial_expired', trialEndsAt: snap?.trialEndsAt }); return; }
    if (entitlement?.isAuthenticated && activeLoopsCount > activeLoopsLimit) { entitlement.openPaywall({ reason: 'active_loop_limit', used: activeLoopsCount, limit: activeLoopsLimit }); return; }
    void runAutopilotCycle();
  };
  return { snap, profilesLimit, trialDays, isLoopModalOpen, setIsLoopModalOpen, onOpenNewLoop, onRunCycle };
}

export function AppTopbar(): ReactElement {
  const { state, cycleBannerMessage, clearCycleBanner, toggleMasterAutopilot } = useAutopilot();
  const activeLoopsCount = state.loops.filter((loop) => loop.isActive).length;
  const ctrl = useTopbarActions(state.loops.length, activeLoopsCount);

  return (
    <>
      <header className="sticky top-0 z-20 max-w-full overflow-x-clip border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="flex min-h-14 max-w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-3 py-2 sm:px-4 2xl:h-14 2xl:flex-nowrap 2xl:py-0">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
            <MasterAutopilotButton enabled={state.settings.masterAutopilotEnabled} activeLoopsCount={activeLoopsCount} dailyCap={state.settings.dailyApplicationCap} onToggle={toggleMasterAutopilot} />
            <QuotaUsagePills
              exportsRemaining={ctrl.snap?.downloadsRemaining ?? 3}
              exportsLimit={ctrl.snap?.downloadsLimit ?? 3}
              isFreePlan={(ctrl.snap?.planId ?? 'aim_free') === 'aim_free'}
              profilesCount={state.loops.length}
              profilesLimit={ctrl.profilesLimit}
              trialDaysRemaining={ctrl.trialDays}
            />
          </div>
          <TopbarActions onRunCycle={ctrl.onRunCycle} onOpenNewLoop={ctrl.onOpenNewLoop} />
        </div>
        {cycleBannerMessage ? <CycleFeedbackBanner message={cycleBannerMessage} onDismiss={clearCycleBanner} /> : null}
      </header>
      <NewLoopModal open={ctrl.isLoopModalOpen} onClose={() => ctrl.setIsLoopModalOpen(false)} />
      <GuidedApplyDrawerHost />
    </>
  );
}
