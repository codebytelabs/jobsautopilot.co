'use client';

import { ArrowUpRight, Power } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { ActionHoldTray } from './action-hold-tray';
import { ActiveLoopsGrid } from './active-loops-grid';
import { AutopilotKpiStrip } from './autopilot-kpi-strip';
import { LiveActivityStream } from './live-activity-stream';

function MasterStatusToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}): ReactElement {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors ${
        enabled
          ? 'border-emerald/40 bg-emerald-tint text-emerald'
          : 'border-border bg-surface-subtle text-ink-secondary'
      }`}
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${enabled ? 'bg-emerald animate-pulse' : 'bg-ink-tertiary'}`}
      />
      <Power className="size-3.5" aria-hidden="true" />
      <span>{enabled ? 'Autopilot ON' : 'Autopilot Paused'}</span>
    </button>
  );
}

function CommandHeader(): ReactElement {
  const { state, toggleMasterAutopilot, runAutopilotCycle } = useAutopilot();
  const { masterAutopilotEnabled, dailyApplicationCap, lastCycleAtLabel } = state.settings;

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <MasterStatusToggle enabled={masterAutopilotEnabled} onToggle={toggleMasterAutopilot} />
          <span className="tabular-telemetry text-xs text-ink-tertiary">
            Daily cap <bdi dir="ltr">{dailyApplicationCap}</bdi> · Last cycle{' '}
            <bdi dir="ltr">{lastCycleAtLabel}</bdi>
          </span>
        </div>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">
          Autopilot Command Center
        </h1>
        <p className="text-sm text-ink-secondary">
          100% Grounded in Your CV across parallel Role Loops, 24/7 direct submissions, and dream holds.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <Link
          href="/jobs"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3.5 text-xs font-medium text-ink transition-colors hover:border-border-strong"
        >
          <span>Open Jobs Portal</span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => runAutopilotCycle()}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-cobalt-btn px-4 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
        >
          <span>⚡ Run Autopilot Cycle</span>
        </button>
      </div>
    </header>
  );
}

export function AutopilotDashboard(): ReactElement {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <CommandHeader />
      <AutopilotKpiStrip />
      <ActiveLoopsGrid />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ActionHoldTray />
        </div>
        <div className="xl:col-span-5">
          <LiveActivityStream />
        </div>
      </div>
    </div>
  );
}
