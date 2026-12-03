'use client';

import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { BaseCvEditor } from './base-cv-editor';
import { LoopStudioPanel } from './loop-studio-panel';

export function ProfilesStudio(): ReactElement {
  const { state, updateBaseCv, updateLoop } = useAutopilot();
  const activeCount = state.loops.filter((l) => l.isActive).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">My Profiles &amp; CVs</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Maintain one grounded Base CV and tune how each Role Loop angles your experience.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
          <span className="tabular-telemetry rounded-full border border-border bg-surface px-3 py-1">
            <bdi dir="ltr">{state.baseCv.experiences.length}</bdi> roles
          </span>
          <span className="tabular-telemetry rounded-full border border-border bg-surface px-3 py-1">
            <bdi dir="ltr">{state.baseCv.skills.length}</bdi> verified skills
          </span>
          <span className="tabular-telemetry rounded-full border border-border bg-emerald-tint px-3 py-1 text-emerald">
            <bdi dir="ltr">{activeCount}</bdi> active loops
          </span>
        </div>
      </header>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <BaseCvEditor baseCv={state.baseCv} onUpdate={updateBaseCv} />
        </div>
        <div className="lg:col-span-7">
          <LoopStudioPanel baseCv={state.baseCv} loops={state.loops} jobs={state.jobs} onUpdateLoop={updateLoop} />
        </div>
      </div>
    </div>
  );
}
