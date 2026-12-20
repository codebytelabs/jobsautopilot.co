'use client';

import { expandAdjacentJobProfiles } from '@ja/core/tailoring';
import { scoreJobAgainstLoop } from '@ja/core/scoring';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '@ja/core/types';
import { Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import { getPlan } from '../../lib/billing/plans';

export interface ProfilesTrackPaneProps {
  selectedLoopId: string;
  onSelectLoop: (loop: ProfileLoop) => void;
}

const MATCH_MIN = 62;

function loopJobCount(baseCv: BaseCvProfile, loop: ProfileLoop, jobs: readonly PortalJob[]): number {
  let count = 0;
  for (const job of jobs) {
    if (scoreJobAgainstLoop(baseCv, loop, job).score >= MATCH_MIN) count += 1;
  }
  return count;
}

function TrackChip({
  loop,
  matchedCount,
  isSelected,
  onSelect,
}: {
  loop: ProfileLoop;
  matchedCount: number;
  isSelected: boolean;
  onSelect: () => void;
}): ReactElement {
  const shell = isSelected
    ? 'border-cobalt bg-cobalt-tint/50 text-ink'
    : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:bg-surface-subtle hover:text-ink';
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-start transition-colors ${shell}`}
    >
      <span className="text-xs font-semibold">{loop.name}</span>
      <span className="rounded-full border border-border bg-canvas px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-ink-secondary">
        {matchedCount}
      </span>
    </button>
  );
}

function SuggestedChip({
  loop,
  disabled,
  onPreview,
  onAdd,
}: {
  loop: ProfileLoop;
  disabled: boolean;
  onPreview: () => void;
  onAdd: () => void;
}): ReactElement {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border-strong bg-surface-subtle px-2.5 py-1">
      <button type="button" onClick={onPreview} className="text-start">
        <span className="text-sm font-medium text-ink hover:text-cobalt">{loop.name}</span>
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onAdd}
        className="shrink-0 rounded-md border border-cobalt-border bg-cobalt-tint px-2 py-0.5 text-[11px] font-semibold text-cobalt transition-colors hover:bg-cobalt/10 disabled:opacity-45"
      >
        + Add
      </button>
    </div>
  );
}

function customProfileLoopPayload(name: string, template: ProfileLoop, isActive: boolean): Omit<ProfileLoop, 'id' | 'stats'> {
  return {
    name,
    roleTitles: [name],
    targetCountries: template.targetCountries,
    workModes: template.workModes,
    minSalaryUsd: template.minSalaryUsd,
    currency: template.currency,
    stretchMode: template.stretchMode,
    autopilotMode: template.autopilotMode,
    dreamThreshold: template.dreamThreshold,
    dailyLimit: template.dailyLimit,
    visaSponsorshipNeeded: template.visaSponsorshipNeeded,
    isActive,
    highlightedSkills: template.highlightedSkills.slice(0, 5),
    accentAngle: `Verified ${name} track grounded in Base CV facts`,
  };
}

function CustomProfileInput({
  template,
  atProfileCap,
  atActiveCap,
  onCreated,
}: {
  template: ProfileLoop | undefined;
  atProfileCap: boolean;
  atActiveCap: boolean;
  onCreated: (loop: ProfileLoop) => void;
}): ReactElement {
  const { createLoop } = useAutopilot();
  const [draft, setDraft] = useState('');
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const name = draft.trim();
    if (!name || !template || atProfileCap) return;
    const created = createLoop(customProfileLoopPayload(name, template, !atActiveCap));
    if (!created) return;
    onCreated(created);
    setDraft('');
  };
  return (
    <form onSubmit={submit} className="flex min-w-0 gap-1.5">
      <input
        type="text"
        value={draft}
        disabled={atProfileCap}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={atProfileCap ? 'Profile limit reached' : 'Custom profile name'}
        aria-label="Custom profile name"
        className="min-w-0 flex-1 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none disabled:opacity-50"
      />
      <button type="submit" disabled={atProfileCap || !draft.trim()} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2 py-1.5 text-xs font-medium text-ink hover:border-cobalt disabled:opacity-40">
        <Plus className="size-3.5" aria-hidden="true" />
        Add
      </button>
    </form>
  );
}

function SuggestedProfilesBlock(props: {
  suggestedLoops: ProfileLoop[];
  disabled: boolean;
  onSelectLoop: (loop: ProfileLoop) => void;
  activateSuggestedLoop: (loop: ProfileLoop) => void;
}): ReactElement {
  return (
    <div className="space-y-1.5 border-t border-border/70 pt-2">
      <h3 className="text-xs font-semibold text-ink-secondary">Suggested Adjacent Profiles</h3>
      <div className="flex flex-wrap gap-1.5">
        {props.suggestedLoops.slice(0, 3).map((loop) => (
          <SuggestedChip
            key={loop.id}
            loop={loop}
            disabled={props.disabled}
            onPreview={() => props.onSelectLoop(loop)}
            onAdd={() => {
              if (props.disabled) return;
              props.activateSuggestedLoop(loop);
              props.onSelectLoop({ ...loop, isActive: true });
            }}
          />
        ))}
      </div>
    </div>
  );
}

function useTrackLimits(): { profilesLimit: number; activeLoopsLimit: number } {
  const entitlement = useOptionalEntitlement();
  const free = getPlan('aim_free');
  return {
    profilesLimit: entitlement?.snapshot.roleProfilesLimit ?? free.roleProfilesLimit,
    activeLoopsLimit: entitlement?.snapshot.activeLoopsLimit ?? free.activeLoopsLimit,
  };
}

export function ProfilesTrackPane({ selectedLoopId, onSelectLoop }: ProfilesTrackPaneProps): ReactElement {
  const { state, activateSuggestedLoop } = useAutopilot();
  const { profilesLimit, activeLoopsLimit } = useTrackLimits();
  const activeLoops = useMemo(() => state.loops.filter((loop) => loop.isActive), [state.loops]);
  const atProfileCap = state.loops.length >= profilesLimit;
  const atActiveCap = activeLoops.length >= activeLoopsLimit;
  const counts = useMemo(() => new Map(state.loops.map((loop) => [loop.id, loopJobCount(state.baseCv, loop, state.jobs)])), [state.baseCv, state.jobs, state.loops]);
  const suggestedLoops = useMemo(() => expandAdjacentJobProfiles(state.baseCv, state.loops), [state.baseCv, state.loops]);
  const showSuggestions = !atProfileCap && suggestedLoops.length > 0;
  const templateLoop = activeLoops[0] ?? state.loops[0];

  return (
    <section aria-labelledby="studio-profiles-heading" className="flex flex-col gap-2.5 border-b border-border p-3">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="studio-profiles-heading" className="text-xs font-semibold text-ink-secondary">Active profiles</h2>
        <p className="text-[11px] text-ink-tertiary"><bdi dir="ltr" className="tabular-telemetry">{state.loops.length}/{profilesLimit} profiles · {activeLoops.length}/{activeLoopsLimit} active</bdi> · {MATCH_MIN}%+ fit</p>
      </header>
      <div className="flex flex-wrap gap-1.5">
        {activeLoops.map((loop) => <TrackChip key={loop.id} loop={loop} matchedCount={counts.get(loop.id) ?? 0} isSelected={loop.id === selectedLoopId} onSelect={() => onSelectLoop(loop)} />)}
      </div>
      {atProfileCap || atActiveCap ? (
        <p role="status" className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-[11px] text-ink-secondary">Free pilot includes up to {profilesLimit} saved Role Profiles ({activeLoopsLimit} active loop at a time).</p>
      ) : null}
      {showSuggestions ? <SuggestedProfilesBlock suggestedLoops={suggestedLoops} disabled={atProfileCap || atActiveCap} onSelectLoop={onSelectLoop} activateSuggestedLoop={activateSuggestedLoop} /> : null}
      <CustomProfileInput template={templateLoop} atProfileCap={atProfileCap} atActiveCap={atActiveCap} onCreated={onSelectLoop} />
    </section>
  );
}