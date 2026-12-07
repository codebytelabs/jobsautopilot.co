'use client';

import { expandAdjacentJobProfiles } from '@ja/core/tailoring';
import { scoreJobAgainstLoop } from '@ja/core/scoring';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '@ja/core/types';
import { Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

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

function TrackRow({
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
    ? 'border-cobalt bg-cobalt-tint/40'
    : 'border-border bg-surface hover:border-border-strong hover:bg-surface-subtle';
  return (
    <button type="button" onClick={onSelect} aria-pressed={isSelected} className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-start transition-colors ${shell}`}>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{loop.name}</p>
        <p className="truncate text-xs text-ink-secondary">{loop.roleTitles[0] ?? loop.name}</p>
      </div>
      <span className="shrink-0 rounded-full border border-border bg-canvas px-2 py-0.5 text-[11px] font-medium tabular-nums text-ink-secondary">
        {matchedCount}
      </span>
    </button>
  );
}

function SuggestedRow({
  loop,
  onPreview,
  onAdd,
}: {
  loop: ProfileLoop;
  onPreview: () => void;
  onAdd: () => void;
}): ReactElement {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-dashed border-border-strong bg-surface-subtle px-3 py-2">
      <button type="button" onClick={onPreview} className="min-w-0 flex-1 text-start">
        <p className="truncate text-sm font-medium text-ink">{loop.name}</p>
        <p className="truncate text-xs text-ink-secondary">{loop.roleTitles.join(' · ')}</p>
      </button>
      <button type="button" onClick={onAdd} className="shrink-0 rounded-lg border border-cobalt-border bg-cobalt-tint px-2.5 py-1 text-xs font-semibold text-cobalt transition-colors hover:bg-cobalt/10">
        + Add
      </button>
    </div>
  );
}

function customProfileLoopPayload(name: string, template: ProfileLoop): Omit<ProfileLoop, 'id' | 'stats'> {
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
    isActive: true,
    highlightedSkills: template.highlightedSkills.slice(0, 5),
    accentAngle: `Verified ${name} track grounded in Base CV facts`,
  };
}

function CustomProfileInput({ template, onCreated }: { template: ProfileLoop | undefined; onCreated: (loop: ProfileLoop) => void }): ReactElement {
  const { createLoop } = useAutopilot();
  const [draft, setDraft] = useState('');
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const name = draft.trim();
    if (!name || !template) return;
    onCreated(createLoop(customProfileLoopPayload(name, template)));
    setDraft('');
  };
  return (
    <form onSubmit={submit} className="flex min-w-0 gap-1.5">
      <input
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Custom profile name"
        aria-label="Custom profile name"
        className="min-w-0 flex-1 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none"
      />
      <button type="submit" disabled={!draft.trim()} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2 py-1.5 text-xs font-medium text-ink hover:border-cobalt disabled:opacity-40">
        <Plus className="size-3.5" aria-hidden="true" />
        Add
      </button>
    </form>
  );
}

function SuggestedProfilesBlock(props: {
  suggestedLoops: ProfileLoop[];
  onSelectLoop: (loop: ProfileLoop) => void;
  activateSuggestedLoop: (loop: ProfileLoop) => void;
}): ReactElement {
  return (
    <div className="space-y-2 border-t border-border pt-3">
      <h3 className="text-xs font-semibold text-ink-secondary">Suggested Adjacent Profiles</h3>
      {props.suggestedLoops.slice(0, 4).map((loop) => (
        <SuggestedRow
          key={loop.id}
          loop={loop}
          onPreview={() => props.onSelectLoop(loop)}
          onAdd={() => {
            props.activateSuggestedLoop(loop);
            props.onSelectLoop({ ...loop, isActive: true });
          }}
        />
      ))}
    </div>
  );
}

export function ProfilesTrackPane({ selectedLoopId, onSelectLoop }: ProfilesTrackPaneProps): ReactElement {
  const { state, activateSuggestedLoop } = useAutopilot();
  const activeLoops = useMemo(() => state.loops.filter((loop) => loop.isActive), [state.loops]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const loop of state.loops) {
      map.set(loop.id, loopJobCount(state.baseCv, loop, state.jobs));
    }
    return map;
  }, [state.baseCv, state.jobs, state.loops]);
  const suggestedLoops = useMemo(() => expandAdjacentJobProfiles(state.baseCv, state.loops), [state.baseCv, state.loops]);
  const showSuggestions = state.loops.length <= 3 && suggestedLoops.length > 0;
  const templateLoop = activeLoops[0] ?? state.loops[0];

  return (
    <section aria-labelledby="studio-profiles-heading" className="flex h-full flex-col gap-3 p-3">
      <header>
        <h2 id="studio-profiles-heading" className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
          Active profiles
        </h2>
        <p className="mt-0.5 text-[11px] text-ink-tertiary">Switch tracks — counts show roles at {MATCH_MIN}%+ fit.</p>
      </header>
      <div className="space-y-1.5">
        {activeLoops.map((loop) => (
          <TrackRow
            key={loop.id}
            loop={loop}
            matchedCount={counts.get(loop.id) ?? 0}
            isSelected={loop.id === selectedLoopId}
            onSelect={() => onSelectLoop(loop)}
          />
        ))}
      </div>
      {showSuggestions ? (
        <SuggestedProfilesBlock suggestedLoops={suggestedLoops} onSelectLoop={onSelectLoop} activateSuggestedLoop={activateSuggestedLoop} />
      ) : null}
      <CustomProfileInput template={templateLoop} onCreated={onSelectLoop} />
    </section>
  );
}