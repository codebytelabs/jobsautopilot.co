'use client';

import type { AutopilotWorkspaceState, ProfileLoop } from '@ja/core/types';
import { BrandLogo } from '@ja/ui';
import { ArrowRight, Edit3, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { ThemeToggle } from '../shell/theme-toggle';

export interface OnboardingSummaryProps {
  state: AutopilotWorkspaceState;
  onEdit: () => void;
}

function SummaryHeader(): ReactElement {
  return (
    <header className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
            <BrandLogo variant="lockup" size="md" showDomain />
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald/40 bg-emerald-tint px-2.5 py-0.5 text-xs font-medium text-emerald">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Read-Only Summary
          </span>
        </div>
        <ThemeToggle />
      </div>
      <h1 className="font-serif text-2xl font-semibold tracking-tight text-ink">Your Workspace Setup</h1>
      <p className="text-sm text-ink-secondary">
        Your workspace is already configured. Review your active setup below or choose Edit setup to make changes.
      </p>
    </header>
  );
}

function formatLoopComp(loop: ProfileLoop): string {
  return loop.minSalaryUsd > 0 ? `${loop.currency} ${loop.minSalaryUsd.toLocaleString('en-US')}` : 'Not set';
}

function LoopSummaryRow({ loop }: { loop: ProfileLoop }): ReactElement {
  return (
    <li className="rounded-xl border border-border bg-surface-subtle p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink">{loop.name}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${loop.isActive ? 'bg-emerald-tint text-emerald' : 'bg-canvas text-ink-tertiary'}`}>
          {loop.isActive ? 'Active' : 'Paused'}
        </span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
        <span>Regions: {loop.targetCountries.length > 0 ? loop.targetCountries.join(', ') : 'None'}</span>
        <span>Modes: {loop.workModes.join(', ')}</span>
        <span>Comp: <bdi dir="ltr" className="tabular-telemetry">{formatLoopComp(loop)}</bdi></span>
      </div>
    </li>
  );
}

function BaseCvSummaryCard({ state }: { state: AutopilotWorkspaceState }): ReactElement {
  const { baseCv, answerVault } = state;
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Base CV</h2>
      <p className="mt-1 text-base font-semibold text-ink">{baseCv.fullName}</p>
      <p className="text-sm text-ink-secondary">{baseCv.headline || 'No headline set'}</p>
      <dl className="mt-3 grid gap-2 text-xs text-ink-secondary sm:grid-cols-2">
        <div>
          <dt className="text-ink-tertiary">Email</dt>
          <dd className="font-medium text-ink">{baseCv.email || 'Not provided'}</dd>
        </div>
        <div>
          <dt className="text-ink-tertiary">Notice period</dt>
          <dd className="font-medium text-ink">{answerVault?.noticePeriodLabel || 'Not provided'}</dd>
        </div>
      </dl>
    </div>
  );
}

export function OnboardingSummary({ state, onEdit }: OnboardingSummaryProps): ReactElement {
  const activeCount = state.loops.filter((l) => l.isActive).length;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <SummaryHeader />
      <section aria-label="Configured workspace summary" className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <BaseCvSummaryCard state={state} />
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Role Loops</h2>
            <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
              <bdi dir="ltr" className="tabular-telemetry">{activeCount} active · {state.loops.length} saved</bdi>
            </span>
          </div>
          {state.loops.length > 0 ? (
            <ul className="space-y-2">
              {state.loops.map((loop) => <LoopSummaryRow key={loop.id} loop={loop} />)}
            </ul>
          ) : (
            <p className="text-xs text-ink-tertiary">No role loops saved yet.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Link href="/studio" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-4 py-2 text-xs font-medium text-ink hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
            <span>Return to Studio</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </Link>
          <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit setup</span>
          </button>
        </div>
      </section>
    </div>
  );
}
