'use client';

import { Plus, X } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import type { ProfileLoop, StretchMode } from '@ja/core/types';

export interface StepRoleLoopsProps {
  loops: ProfileLoop[];
  onToggleLoop: (loopId: string) => void;
  onUpdateLoop: (loopId: string, patch: Partial<ProfileLoop>) => void;
  onAddLoop: (name: string, roleTitle: string, stretchMode: StretchMode) => void;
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
        <input type="text" aria-label={`Add role title for ${loop.name}`} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTitle(); } }} placeholder="Add role title (e.g. Staff Systems Eng)" className="flex-1 rounded-lg border border-border bg-canvas px-2.5 py-1 text-xs text-ink focus:border-cobalt focus:outline-none" />
        <button type="button" onClick={addTitle} className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink hover:border-border-strong">
          + Tag
        </button>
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
        <label className="flex items-center gap-2 text-xs text-ink-secondary">
          <span>Stretch:</span>
          <select aria-label={`Stretch mode for ${loop.name}`} value={loop.stretchMode} onChange={(e) => onUpdate({ stretchMode: e.target.value as StretchMode })} className="rounded-lg border border-border bg-canvas px-2.5 py-1 text-xs font-medium text-ink focus:border-cobalt focus:outline-none">
            {STRETCH_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </label>
      </div>
      <RoleTitleTags loop={loop} onChangeTitles={(roleTitles) => onUpdate({ roleTitles })} />
    </div>
  );
}

function AddLoopForm({ onAddLoop }: { onAddLoop: (name: string, roleTitle: string, stretchMode: StretchMode) => void }): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [stretchMode, setStretchMode] = useState<StretchMode>('smart_restitch');
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddLoop(name.trim(), roleTitle.trim() || name.trim(), stretchMode);
    setName(''); setRoleTitle(''); setIsOpen(false);
  };
  if (!isOpen) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-strong bg-surface-subtle py-3 text-xs font-medium text-ink hover:border-cobalt hover:text-cobalt">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> + Add Custom Loop
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl border border-cobalt/40 bg-surface p-4 sm:grid-cols-3">
      <input type="text" required aria-label="Custom loop name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Loop name (e.g. DevRel Lead)" className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none" />
      <input type="text" aria-label="Primary target role title" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Target role title" className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none" />
      <div className="flex gap-2">
        <select aria-label="Custom loop stretch mode" value={stretchMode} onChange={(e) => setStretchMode(e.target.value as StretchMode)} className="flex-1 rounded-lg border border-border bg-canvas px-2 py-1.5 text-xs text-ink">
          {STRETCH_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
        <button type="submit" className="rounded-lg bg-cobalt px-3 py-1.5 text-xs font-medium text-surface">Save</button>
        <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg border border-border px-2.5 py-1.5 text-xs text-ink-secondary">Cancel</button>
      </div>
    </form>
  );
}

export function StepRoleLoops({ loops, onToggleLoop, onUpdateLoop, onAddLoop }: StepRoleLoopsProps): ReactElement {
  return (
    <section aria-labelledby="step-loops-heading" className="space-y-4">
      <div>
        <h2 id="step-loops-heading" className="text-lg font-semibold tracking-tight text-ink">2. Pick &amp; Tune Your Role Loops</h2>
        <p className="text-sm text-ink-secondary">Run parallel tracks from one Base CV — each loop emphasizes its own verified angle.</p>
      </div>
      <div className="space-y-3">
        {loops.map((loop) => (
          <LoopSetupCard key={loop.id} loop={loop} onToggle={() => onToggleLoop(loop.id)} onUpdate={(patch) => onUpdateLoop(loop.id, patch)} />
        ))}
      </div>
      <AddLoopForm onAddLoop={onAddLoop} />
    </section>
  );
}
