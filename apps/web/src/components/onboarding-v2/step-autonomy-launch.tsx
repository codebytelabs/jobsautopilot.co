'use client';

import { CheckCircle2, Rocket, ShieldCheck, Zap } from 'lucide-react';
import type { ReactElement } from 'react';
import type { AutopilotMode } from '@ja/core/types';
import { ProcessingTelemetry } from './processing-telemetry';

export interface StepAutonomyLaunchProps {
  selectedMode: AutopilotMode;
  activeLoopsCount: number;
  countriesSummary: string;
  dailyCap: number;
  submitLabel?: string;
  onSelectMode: (mode: AutopilotMode) => void;
  onLaunch: () => void;
}

interface ModeOption {
  mode: AutopilotMode;
  title: string;
  badge: string;
  description: string;
}

const MODE_OPTIONS: readonly ModeOption[] = [
  {
    mode: 'dream_review',
    title: 'Priority Hold (92%+)',
    badge: 'Hold 92%+ Priority Roles',
    description: "Prepare tailored packets for strong matches and hold top-fit priority roles for closer review. You always review and submit on the employer's site.",
  },
  {
    mode: 'full_autopilot',
    title: 'Auto-Prep Packets',
    badge: 'Max Daily Prep',
    description: "Stage tailored packets for every direct ATS match up to your daily packet prep cap and flag login walls or complex portals for review. You always review and submit on the employer's site.",
  },
  {
    mode: 'copilot',
    title: 'Manual Prep Only',
    badge: 'Manual Review',
    description: "Prepare tailored CVs and drafted screening answers only when you queue them for review. You always review and submit on the employer's site.",
  },
];

function AutonomyModeCard({ option, isSelected, onSelect }: { option: ModeOption; isSelected: boolean; onSelect: () => void }): ReactElement {
  return (
    <button type="button" role="radio" aria-checked={isSelected} onClick={onSelect} className={`w-full rounded-xl border p-4 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${isSelected ? 'border-cobalt bg-cobalt-tint' : 'border-border bg-surface hover:border-border-strong'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${isSelected ? 'border-cobalt-btn bg-cobalt-btn' : 'border-border-strong bg-canvas'}`}>
            {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-ink-on-cobalt" />}
          </span>
          <span className="text-sm font-semibold text-ink">{option.title}</span>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${isSelected ? 'bg-cobalt-btn text-ink-on-cobalt' : 'bg-surface-subtle text-ink-secondary'}`}>{option.badge}</span>
      </div>
      <p className="mt-2 ps-6 text-xs leading-relaxed text-ink-secondary">{option.description}</p>
    </button>
  );
}

function LaunchSummaryCard({ activeLoopsCount, countriesSummary, dailyCap }: { activeLoopsCount: number; countriesSummary: string; dailyCap: number }): ReactElement {
  return (
    <div className="rounded-xl border border-emerald/35 bg-emerald-tint p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald">
          <Rocket className="h-4 w-4" aria-hidden="true" />
          <span>Ready to Launch</span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Grounded in your CV
        </span>
      </div>
      <p className="mt-2 text-sm font-medium text-ink">
        <bdi dir="ltr" className="tabular-telemetry">{activeLoopsCount}</bdi> Active Loops · {countriesSummary} · Daily Packet Cap{' '}
        <bdi dir="ltr" className="tabular-telemetry">{dailyCap}</bdi>
      </p>
    </div>
  );
}

export function StepAutonomyLaunch(props: StepAutonomyLaunchProps): ReactElement {
  return (
    <section aria-labelledby="step-autonomy-heading" className="space-y-4">
      <div>
        <h2 id="step-autonomy-heading" className="text-lg font-semibold tracking-tight text-ink">4. Hybrid Autopilot Autonomy</h2>
        <p className="text-sm text-ink-secondary">Choose how you want packet prep and Guided Apply Kits staged across your active Role Loops. You always review and submit on the employer&apos;s site.</p>
      </div>
      <ProcessingTelemetry />
      <div role="radiogroup" aria-label="Autopilot autonomy mode" className="space-y-3">
        {MODE_OPTIONS.map((option) => (
          <AutonomyModeCard key={option.mode} option={option} isSelected={props.selectedMode === option.mode} onSelect={() => props.onSelectMode(option.mode)} />
        ))}
      </div>
      <LaunchSummaryCard activeLoopsCount={props.activeLoopsCount} countriesSummary={props.countriesSummary} dailyCap={props.dailyCap} />
      <div className="flex justify-end pt-1">
        <button type="button" onClick={props.onLaunch} className="inline-flex items-center gap-2 rounded-lg bg-cobalt-btn px-5 py-2.5 text-sm font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
          <Zap className="h-4 w-4" aria-hidden="true" />
          <span>{props.submitLabel ?? 'Save & Start My Autopilot'}</span>
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}