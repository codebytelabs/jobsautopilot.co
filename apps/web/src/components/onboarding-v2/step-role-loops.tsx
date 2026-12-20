'use client';

import type { BaseCvProfile, OpenEndedIntent, ProfileLoop, StretchMode } from '@ja/core/types';
import { Plus, X } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { expandAdjacentJobProfiles } from '../../../../../packages/core/src/tailoring/role-expander';
import { FREE_ACTIVE_LOOP_LIMIT, FREE_LOOP_LIMIT } from './onboarding-draft';

export interface StepRoleLoopsProps {
  baseCv: BaseCvProfile;
  loops: ProfileLoop[];
  maxLoops?: number;
  maxActiveLoops?: number;
  intent?: OpenEndedIntent | null;
  onToggleLoop: (loopId: string) => void;
  onUpdateLoop: (loopId: string, patch: Partial<ProfileLoop>) => void;
  onAddLoop: (name: string, roleTitle: string, stretchMode: StretchMode) => void;
  onIncludeSuggested: (loop: ProfileLoop) => void;
}

const STRETCH_OPTIONS: ReadonlyArray<{ value: StretchMode; label: string }> = [
  { value: 'strict', label: 'Strict Match' },
  { value: 'smart_restitch', label: 'Smart Re-Stitch' },
  { value: 'stretch_pivot', label: 'Pivot Stretch' },
];

function RoleTitleTags({ loop, onChangeTitles }: { loop: ProfileLoop; onChangeTitles: (titles: string[]) => void }): ReactElement {
  const [draft, setDraft] = useState('');
  const addTitle = (): void => {
    const clean = draft.trim();
    if (!clean || loop.roleTitles.some((t) => t.toLowerCase() === clean.toLowerCase())) return;
    onChangeTitles([...loop.roleTitles, clean]);
    setDraft('');
  };
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {loop.roleTitles.map((title) => (
          <span key={title} className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs text-ink">
            <span>{title}</span>
            {loop.roleTitles.length > 1 && (
              <button type="button" aria-label={`Remove role title ${title}`} onClick={() => onChangeTitles(loop.roleTitles.filter((t) => t !== title))} className="text-ink-tertiary hover:text-crimson">
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input type="text" aria-label={`Add role title for ${loop.name}`} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTitle(); } }} placeholder="Add role title" className="flex-1 rounded-lg border border-border bg-canvas px-2.5 py-1 text-xs text-ink focus:border-cobalt focus:outline-none" />
        <button type="button" onClick={addTitle} className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink">+ Tag</button>
      </div>
    </div>
  );
}

function LoopSetupCard({ loop, onToggle, onUpdate }: { loop: ProfileLoop; onToggle: () => void; onUpdate: (patch: Partial<ProfileLoop>) => void }): ReactElement {
  return (
    <div className={`rounded-xl border p-4 transition-colors ${loop.isActive ? 'border-border-strong bg-surface' : 'border-border bg-surface-subtle opacity-75'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button type="button" role="switch" aria-checked={loop.isActive} aria-label={`Toggle ${loop.name}`} onClick={onToggle} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${loop.isActive ? 'border-emerald/40 bg-emerald-tint text-emerald' : 'border-border bg-canvas text-ink-tertiary'}`}>
            <span className={`h-2 w-2 rounded-full ${loop.isActive ? 'bg-emerald' : 'bg-ink-tertiary'}`} />
            {loop.isActive ? 'Active' : 'Off'}
          </button>
          <span className="text-sm font-semibold text-ink">{loop.name}</span>
        </div>
        <select aria-label={`Stretch mode for ${loop.name}`} value={loop.stretchMode} onChange={(e) => onUpdate({ stretchMode: e.target.value as StretchMode })} className="rounded-lg border border-border bg-canvas px-2.5 py-1 text-xs font-medium text-ink">
          {STRETCH_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
      </div>
      <RoleTitleTags loop={loop} onChangeTitles={(roleTitles) => onUpdate({ roleTitles })} />
    </div>
  );
}

function SuggestedProfileRow({ loop, isIncluded, disabled, onInclude }: { loop: ProfileLoop; isIncluded: boolean; disabled: boolean; onInclude: () => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2">
      <div>
        <p className="text-sm font-medium text-ink">{loop.name}</p>
        <p className="text-xs text-ink-secondary">{loop.roleTitles.join(' · ')}</p>
      </div>
      <button type="button" disabled={disabled && !isIncluded} onClick={onInclude} aria-pressed={isIncluded} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-45 ${isIncluded ? 'border-emerald/40 bg-emerald-tint text-emerald' : 'border-cobalt/40 bg-cobalt-tint text-cobalt hover:bg-cobalt/10'}`}>
        {isIncluded ? 'Included' : '+ Include Track'}
      </button>
    </div>
  );
}

function AddLoopForm({ atLimit, maxLoops, maxActiveLoops, onAddLoop }: { atLimit: boolean; maxLoops: number; maxActiveLoops: number; onAddLoop: (name: string, roleTitle: string, stretchMode: StretchMode) => void }): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [stretchMode, setStretchMode] = useState<StretchMode>('smart_restitch');
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (atLimit || !name.trim()) return;
    onAddLoop(name.trim(), roleTitle.trim() || name.trim(), stretchMode);
    setName(''); setRoleTitle(''); setIsOpen(false);
  };
  if (atLimit) {
    return (
      <p role="status" className="rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-ink-secondary">
        Free pilot includes up to {maxLoops} saved Role Profiles ({maxActiveLoops} active loop at a time) — edit an existing loop above, or upgrade later for more tracks.
      </p>
    );
  }
  if (!isOpen) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-strong bg-surface-subtle py-3 text-xs font-medium text-ink hover:border-cobalt hover:text-cobalt">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Custom Loop
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl border border-cobalt/40 bg-surface p-4 sm:grid-cols-3">
      <input type="text" required aria-label="Custom loop name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Loop name" className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none" />
      <input type="text" aria-label="Primary target role title" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Target role title" className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none" />
      <div className="flex gap-2 sm:col-span-1">
        <select aria-label="Custom loop stretch mode" value={stretchMode} onChange={(e) => setStretchMode(e.target.value as StretchMode)} className="flex-1 rounded-lg border border-border bg-canvas px-2 py-1.5 text-xs text-ink">
          {STRETCH_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
        <button type="submit" className="rounded-lg bg-cobalt-btn px-3 py-1.5 text-xs font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">Save</button>
        <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg border border-border px-2.5 py-1.5 text-xs text-ink-secondary">Cancel</button>
      </div>
    </form>
  );
}

export function StepRoleLoops({ baseCv, loops, maxLoops = FREE_LOOP_LIMIT, maxActiveLoops = FREE_ACTIVE_LOOP_LIMIT, intent, onToggleLoop, onUpdateLoop, onAddLoop, onIncludeSuggested }: StepRoleLoopsProps): ReactElement {
  const suggestions = useMemo(() => expandAdjacentJobProfiles(baseCv, loops, intent ?? undefined), [baseCv, loops, intent]);
  const activeCount = loops.filter((loop) => loop.isActive).length;
  const atLimit = loops.length >= maxLoops;
  const atActiveLimit = activeCount >= maxActiveLoops;
  const showSuggestions = !atLimit && suggestions.length > 0;
  return (
    <section aria-labelledby="step-loops-heading" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="step-loops-heading" className="text-lg font-semibold tracking-tight text-ink">2. Pick &amp; Tune Your Role Loops</h2>
          <p className="text-sm text-ink-secondary">Run parallel tracks from one Base CV — each loop emphasizes its own verified angle.</p>
        </div>
        <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary">
          <bdi dir="ltr" className="tabular-telemetry">Loops {loops.length}/{maxLoops} · Active {activeCount}/{maxActiveLoops}</bdi>
        </span>
      </div>
      {atActiveLimit && !atLimit ? (
        <p role="status" className="rounded-xl border border-border bg-surface-subtle px-3.5 py-2 text-xs text-ink-secondary">
          Free pilot includes up to {maxLoops} saved Role Profiles ({maxActiveLoops} active loop at a time). Additional profiles start paused.
        </p>
      ) : null}
      <div className="space-y-3">
        {loops.map((loop) => (
          <LoopSetupCard key={loop.id} loop={loop} onToggle={() => onToggleLoop(loop.id)} onUpdate={(patch) => onUpdateLoop(loop.id, patch)} />
        ))}
      </div>
      {showSuggestions && (
        <div className="space-y-2 rounded-xl border border-border bg-surface p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Suggested adjacent profiles</h3>
          {suggestions.slice(0, maxLoops - loops.length + 1).map((loop) => (
            <SuggestedProfileRow key={loop.id} loop={loop} disabled={atLimit} isIncluded={loops.some((item) => item.id === loop.id && item.isActive)} onInclude={() => onIncludeSuggested(loop)} />
          ))}
        </div>
      )}
      <AddLoopForm atLimit={atLimit} maxLoops={maxLoops} maxActiveLoops={maxActiveLoops} onAddLoop={onAddLoop} />
    </section>
  );
}
