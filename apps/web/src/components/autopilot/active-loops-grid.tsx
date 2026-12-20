'use client';

import type { AutopilotMode, ProfileLoop } from '@ja/core/types';
import { Plus, X } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import { LoopCard } from './loop-card';

function buildDraftLoop(
  name: string,
  countriesInput: string,
  salaryInput: number,
  mode: AutopilotMode,
  isActive: boolean,
  highlightedSkills: readonly string[],
): Omit<ProfileLoop, 'id' | 'stats'> {
  const countries = countriesInput.split(',').map((item) => item.trim()).filter(Boolean);
  return {
    name: name.trim(),
    roleTitles: [name.trim()],
    targetCountries: countries.length > 0 ? countries : ['US', 'Global Remote'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: Number.isFinite(salaryInput) && salaryInput > 0 ? salaryInput : 150000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: mode,
    dreamThreshold: 92,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive,
    highlightedSkills: [...highlightedSkills],
    accentAngle: `Tailored ${name.trim()} track anchored strictly to verified Base CV achievements`,
  };
}

interface QuickDraftState { name: string; countries: string; salary: string; mode: AutopilotMode }

function QuickLoopInputs({ draft, onChange }: { draft: QuickDraftState; onChange: (next: QuickDraftState) => void }): ReactElement {
  return (
    <>
      <input
        type="text" required value={draft.name} onChange={(e) => onChange({ ...draft, name: e.target.value })}
        placeholder="Loop title (e.g. Staff Security Engineer)" aria-label="Role loop title"
        className="min-h-9 rounded-md border border-border bg-canvas px-3 text-xs text-ink placeholder:text-ink-tertiary"
      />
      <input
        type="text" value={draft.countries} onChange={(e) => onChange({ ...draft, countries: e.target.value })}
        placeholder="US, UK, SG, Remote" aria-label="Target regions"
        className="min-h-9 rounded-md border border-border bg-canvas px-3 text-xs text-ink placeholder:text-ink-tertiary"
      />
      <div className="flex gap-2">
        <input
          type="number" min={40000} step={5000} value={draft.salary} onChange={(e) => onChange({ ...draft, salary: e.target.value })}
          aria-label="Minimum annual salary USD" className="min-h-9 w-28 rounded-md border border-border bg-canvas px-2.5 text-xs text-ink tabular-telemetry"
        />
        <select
          value={draft.mode} onChange={(e) => onChange({ ...draft, mode: e.target.value as AutopilotMode })}
          aria-label="Autonomy mode" className="min-h-9 flex-1 rounded-md border border-border bg-canvas px-2 text-xs text-ink"
        >
          <option value="full_autopilot">Auto-Prep Packets</option>
          <option value="dream_review">Dream Hold 92%+</option>
          <option value="copilot">Copilot Only</option>
        </select>
      </div>
    </>
  );
}

function QuickNewLoopForm({
  canActivateNew,
  defaultSkills,
  onCreate,
  onCancel,
}: {
  canActivateNew: boolean;
  defaultSkills: readonly string[];
  onCreate: (input: Omit<ProfileLoop, 'id' | 'stats'>) => void;
  onCancel: () => void;
}): ReactElement {
  const [draft, setDraft] = useState<QuickDraftState>({ name: '', countries: 'US, UK, Global Remote', salary: '155000', mode: 'dream_review' });
  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    onCreate(buildDraftLoop(draft.name, draft.countries, Number(draft.salary), draft.mode, canActivateNew, defaultSkills));
    onCancel();
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-xl border border-cobalt/40 bg-surface p-4 sm:grid-cols-4">
      <QuickLoopInputs draft={draft} onChange={setDraft} />
      <div className="flex items-center justify-end gap-2">
        <button type="button" onClick={onCancel} className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border px-3 text-xs text-ink-secondary hover:text-ink">
          <X className="size-3.5" aria-hidden="true" />
          <span>Cancel</span>
        </button>
        <button type="submit" className="min-h-9 rounded-md bg-cobalt-btn px-3 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          {canActivateNew ? 'Create Loop' : 'Create Paused'}
        </button>
      </div>
    </form>
  );
}

function LoopGridHeader({
  profilesCount, profilesLimit, activeCount, activeLimit, trialDaysRemaining, onToggleAdd,
}: {
  profilesCount: number; profilesLimit: number; activeCount: number; activeLimit: number;
  trialDaysRemaining: number | null; onToggleAdd: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="font-sans text-base font-semibold tracking-tight text-ink">Active Role Loops</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="tabular-telemetry rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
            Profiles <bdi dir="ltr">{profilesCount}/{profilesLimit}</bdi>
          </span>
          <span className="tabular-telemetry rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
            Active <bdi dir="ltr">{activeCount}/{activeLimit}</bdi>
          </span>
          {trialDaysRemaining !== null ? (
            <span className="tabular-telemetry rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">
              Autopilot Trial: <bdi dir="ltr">{trialDaysRemaining}d</bdi> left
            </span>
          ) : null}
        </div>
      </div>
      <button type="button" onClick={onToggleAdd} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        <Plus className="size-3.5 text-cobalt" aria-hidden="true" />
        <span>New Role Loop</span>
      </button>
    </div>
  );
}

export function ActiveLoopsGrid(): ReactElement {
  const { state, createLoop } = useAutopilot();
  const entitlement = useOptionalEntitlement();
  const [isAdding, setIsAdding] = useState(false);
  const snap = entitlement?.snapshot;
  const profilesLimit = snap?.roleProfilesLimit ?? 2;
  const activeLimit = snap?.activeLoopsLimit ?? 1;
  const trialDays = snap ? snap.trialDaysRemaining : 7;
  const activeCount = state.loops.filter((l) => l.isActive).length;

  const handleToggleAdd = (): void => {
    if (!isAdding && state.loops.length >= profilesLimit) {
      if (entitlement) {
        entitlement.openPaywall({ reason: 'profile_limit_exceeded', used: state.loops.length, limit: profilesLimit });
      } else {
        window.dispatchEvent(new CustomEvent('ja:quota-blocked', { detail: { reason: 'profile_limit_exceeded', used: state.loops.length, limit: profilesLimit } }));
      }
      return;
    }
    setIsAdding((prev) => !prev);
  };

  return (
    <section aria-label="Active role loops" className="space-y-3">
      <LoopGridHeader profilesCount={state.loops.length} profilesLimit={profilesLimit} activeCount={activeCount} activeLimit={activeLimit} trialDaysRemaining={trialDays} onToggleAdd={handleToggleAdd} />
      {isAdding ? <QuickNewLoopForm canActivateNew={activeCount < activeLimit} defaultSkills={state.baseCv.skills.slice(0, 4)} onCreate={createLoop} onCancel={() => setIsAdding(false)} /> : null}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {state.loops.map((loop) => <LoopCard key={loop.id} loop={loop} />)}
      </div>
    </section>
  );
}
