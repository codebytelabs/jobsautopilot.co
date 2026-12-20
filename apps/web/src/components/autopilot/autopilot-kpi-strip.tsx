'use client';

import type { AutopilotWorkspaceState, ProfileLoopStats } from '@ja/core/types';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { countConfirmedSubmissions, countPreparedPackets } from '../../lib/autopilot/submission-state';

interface KpiItem {
  id: string;
  label: string;
  value: number;
  detail: string;
  accentClass: string;
}

function sumLoopStat(state: AutopilotWorkspaceState, key: keyof ProfileLoopStats): number {
  return state.loops.reduce((sum, loop) => sum + loop.stats[key], 0);
}

function countTailoredCvs(state: AutopilotWorkspaceState): number {
  const fromStats = sumLoopStat(state, 'restitchedCount');
  const fromApps = state.applications.filter((app) => Boolean(app.restitchedPacket)).length;
  const hasStudioCv = state.baseCv.fullName.trim().length > 0 && state.loops.length > 0;
  return Math.max(fromStats, fromApps, hasStudioCv ? 1 : 0);
}

function buildKpiItems(state: AutopilotWorkspaceState): KpiItem[] {
  const activeLoops = state.loops.filter((loop) => loop.isActive).length;
  const activeScreens = state.applications.filter(
    (app) => app.stage === 'screening' || app.stage === 'interview' || app.stage === 'offer',
  ).length;

  return [
    { id: 'active-loops', label: 'Active Role Loops', value: activeLoops, detail: `${state.loops.length} configured tracks`, accentClass: 'text-emerald' },
    { id: 'jobs-matched', label: 'Jobs Matched', value: Math.max(state.jobs.length, sumLoopStat(state, 'matchedCount')), detail: 'Verified active roles', accentClass: 'text-cobalt' },
    { id: 'cvs-restitched', label: 'CVs Generated', value: countTailoredCvs(state), detail: `${countPreparedPackets(state.applications)} packets prepared`, accentClass: 'text-ink' },
    { id: 'auto-applied', label: 'Confirmed Sends', value: countConfirmedSubmissions(state.applications), detail: 'Self-reported by you', accentClass: 'text-emerald' },
    { id: 'replies-screens', label: 'Replies / Screens', value: Math.max(activeScreens, sumLoopStat(state, 'repliesCount')), detail: 'Live recruiter responses', accentClass: 'text-amber' },
  ];
}

function KpiMetricCard({ item }: { item: KpiItem }): ReactElement {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 hover:border-border-strong">
      <p className="text-xs font-medium text-ink-secondary">{item.label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-telemetry ${item.accentClass}`}>
        <bdi dir="ltr">{item.value}</bdi>
      </p>
      <p className="mt-1 text-xs text-ink-tertiary">{item.detail}</p>
    </div>
  );
}

export function AutopilotKpiStrip(): ReactElement {
  const { state } = useAutopilot();
  const items = buildKpiItems(state);

  return (
    <section aria-label="Autopilot live telemetry" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <KpiMetricCard key={item.id} item={item} />
      ))}
    </section>
  );
}
