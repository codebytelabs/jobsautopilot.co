'use client';

import { formatSalaryFloor } from '@ja/core/country';
import type { AutopilotMode, ProfileLoop } from '@ja/core/types';
import { Globe, Pause, Play, RefreshCw, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { countMatchedJobsForLoop } from '../../lib/autopilot/autopilot-state-helpers';
import { countConfirmedSubmissionsForLoop } from '../../lib/autopilot/submission-state';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';

const MODE_OPTIONS: Array<{ value: AutopilotMode; label: string }> = [
  { value: 'full_autopilot', label: 'Auto-Prep Packets' },
  { value: 'dream_review', label: 'Dream Hold' },
  { value: 'copilot', label: 'Copilot' },
];

function LoopStatusPill({ loop }: { loop: ProfileLoop }): ReactElement {
  return (
    <div className="flex items-center gap-2">
      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${loop.isActive ? 'bg-emerald-tint text-emerald' : 'bg-surface-subtle text-ink-tertiary'}`}>
        {loop.isActive ? 'Loop ON' : 'Paused'}
      </span>
      {loop.visaSponsorshipNeeded ? (
        <span className="rounded-full bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">Visa Priority</span>
      ) : null}
    </div>
  );
}

function LoopCardHeader({
  loop, showSwapButton, onToggle, onSwapActive,
}: {
  loop: ProfileLoop; showSwapButton: boolean; onToggle: () => void; onSwapActive: () => void;
}): ReactElement {
  return (
    <div className="flex min-h-[3.5rem] items-start justify-between gap-2">
      <div className="min-w-0">
        <LoopStatusPill loop={loop} />
        <h3 className="mt-1.5 font-sans text-base font-semibold leading-snug tracking-tight text-ink">{loop.name}</h3>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {showSwapButton ? (
          <button type="button" onClick={onSwapActive} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md border border-cobalt-border bg-cobalt-tint px-2 text-[11px] font-medium text-cobalt transition-colors hover:bg-cobalt-btn hover:text-ink-on-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
            <RefreshCw className="size-3" aria-hidden="true" />
            <span>Swap Active Free</span>
          </button>
        ) : null}
        <button type="button" onClick={onToggle} aria-pressed={loop.isActive} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md border border-border bg-surface-subtle px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
          {loop.isActive ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
          <span>{loop.isActive ? 'Pause' : 'Resume'}</span>
        </button>
      </div>
    </div>
  );
}

function ModeSwitcher({ loop, onSelect }: { loop: ProfileLoop; onSelect: (mode: AutopilotMode) => void }): ReactElement {
  return (
    <div role="group" aria-label={`Autonomy mode for ${loop.name}`} className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-canvas p-1">
      {MODE_OPTIONS.map((option) => {
        const active = loop.autopilotMode === option.value;
        const label = option.value === 'dream_review' ? `Dream ${loop.dreamThreshold}%+` : option.label;
        return (
          <button key={option.value} type="button" aria-pressed={active} onClick={() => onSelect(option.value)} className={`min-h-7 rounded-md px-1.5 text-[11px] font-medium transition-colors ${active ? 'bg-cobalt-tint text-cobalt' : 'text-ink-tertiary hover:text-ink'}`}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

function LoopTelemetryRow({ loop, matchedCount, confirmedCount }: { loop: ProfileLoop; matchedCount: number; confirmedCount: number }): ReactElement {
  return (
    <dl className="grid grid-cols-4 gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-center">
      <div><dt className="text-[11px] text-ink-tertiary">Matched</dt><dd className="tabular-telemetry text-sm font-semibold text-ink"><bdi dir="ltr">{matchedCount}</bdi></dd></div>
      <div><dt className="text-[11px] text-ink-tertiary">Submitted</dt><dd className="tabular-telemetry text-sm font-semibold text-emerald"><bdi dir="ltr">{confirmedCount}</bdi></dd></div>
      <div><dt className="text-[11px] text-ink-tertiary">Prepared</dt><dd className="tabular-telemetry text-sm font-semibold text-amber"><bdi dir="ltr">{loop.stats.needsActionCount}</bdi></dd></div>
      <div><dt className="text-[11px] text-ink-tertiary">Replies</dt><dd className="tabular-telemetry text-sm font-semibold text-cobalt"><bdi dir="ltr">{loop.stats.repliesCount}</bdi></dd></div>
    </dl>
  );
}

function LoopCardActions({ onRun }: { onRun: () => void }): ReactElement {
  return (
    <div className="flex items-center justify-between gap-2 pt-1">
      <Link href="/profiles" className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink">
        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
        <span>Edit Loop</span>
      </Link>
      <button type="button" onClick={onRun} className="inline-flex min-h-8 items-center gap-1 rounded-md bg-cobalt-tint px-2.5 text-xs font-medium text-cobalt transition-colors hover:bg-cobalt-hover hover:text-ink-on-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        <Play className="size-3.5" aria-hidden="true" />
        <span>Run Loop Now</span>
      </button>
    </div>
  );
}

function useLoopControls(loop: ProfileLoop) {
  const { state, toggleLoopActive, updateLoop, runAutopilotCycle } = useAutopilot();
  const entitlement = useOptionalEntitlement();
  const snap = entitlement?.snapshot;
  const activeLoops = state.loops.filter((l) => l.isActive);
  const activeLimit = snap?.activeLoopsLimit ?? 1;
  const trialExpired = snap?.trialDaysRemaining === 0;
  const atActiveCap = !loop.isActive && activeLoops.length >= activeLimit;

  const swapActiveLoopFree = (): void => {
    for (const item of activeLoops) if (item.id !== loop.id) updateLoop(item.id, { isActive: false });
    updateLoop(loop.id, { isActive: true });
  };
  const onToggle = (): void => {
    if (!loop.isActive && trialExpired) { entitlement?.openPaywall({ reason: 'autopilot_trial_expired', trialEndsAt: snap?.trialEndsAt }); return; }
    if (atActiveCap) {
      if (entitlement) entitlement.openPaywall({ reason: 'active_loop_limit', used: activeLoops.length, limit: activeLimit, onFreeEscape: swapActiveLoopFree });
      else swapActiveLoopFree();
      return;
    }
    toggleLoopActive(loop.id);
  };
  const onRun = (): void => {
    if (trialExpired) { entitlement?.openPaywall({ reason: 'autopilot_trial_expired', trialEndsAt: snap?.trialEndsAt }); return; }
    if (atActiveCap) swapActiveLoopFree();
    else if (!loop.isActive) toggleLoopActive(loop.id);
    runAutopilotCycle();
  };
  return { atActiveCap, trialExpired, swapActiveLoopFree, onToggle, onRun, updateLoop };
}

export function LoopCard({ loop }: { loop: ProfileLoop }): ReactElement {
  const { state } = useAutopilot();
  const ctrl = useLoopControls(loop);
  const salaryFloor = formatSalaryFloor(loop.minSalaryUsd, loop.currency);
  const matchedCount = countMatchedJobsForLoop(state.jobs, loop.id);
  const confirmedCount = countConfirmedSubmissionsForLoop(state.applications, loop.id);
  return (
    <article className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 hover:border-border-strong">
      <div className="space-y-3">
        <LoopCardHeader loop={loop} showSwapButton={ctrl.atActiveCap && !ctrl.trialExpired} onToggle={ctrl.onToggle} onSwapActive={ctrl.swapActiveLoopFree} />
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1"><Globe className="size-3.5 text-ink-tertiary" aria-hidden="true" /><span>{loop.targetCountries.join(' · ')}</span></span>
          <span aria-hidden="true" className="text-ink-tertiary">·</span>
          <span className="tabular-telemetry font-medium text-ink"><bdi dir="ltr">{salaryFloor}</bdi></span>
        </div>
        <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">{loop.accentAngle}</p>
      </div>
      <div className="space-y-2.5">
        <LoopTelemetryRow loop={loop} matchedCount={matchedCount} confirmedCount={confirmedCount} />
        <ModeSwitcher loop={loop} onSelect={(autopilotMode) => ctrl.updateLoop(loop.id, { autopilotMode })} />
        <LoopCardActions onRun={ctrl.onRun} />
      </div>
    </article>
  );
}
