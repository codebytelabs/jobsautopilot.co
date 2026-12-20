'use client';

import { restitchCvForJob } from '@ja/core/tailoring';
import type { AutopilotMode, BaseCvProfile, PortalJob, ProfileLoop, StretchMode, WorkArrangement } from '@ja/core/types';
import { Layers, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { CurrencySelector } from '../global-inputs/currency-selector';
import { GlobalLocationPicker } from '../global-inputs/global-location-picker';

const WORK_MODES: readonly WorkArrangement[] = ['remote', 'hybrid', 'onsite'];

function LoopSelectorBar({ loops, selectedId, onSelect }: { loops: readonly ProfileLoop[]; selectedId: string; onSelect: (id: string) => void }): ReactElement {
  return (
    <div className="flex flex-wrap gap-2">
      {loops.map((loop) => (
        <button key={loop.id} type="button" onClick={() => onSelect(loop.id)} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${selectedId === loop.id ? 'border-cobalt bg-cobalt-tint text-cobalt' : 'border-border bg-canvas text-ink-secondary hover:text-ink'}`}>
          <span className={`h-2 w-2 rounded-full ${loop.isActive ? 'bg-emerald' : 'bg-ink-tertiary'}`} aria-hidden="true" />
          <span>{loop.name}</span>
        </button>
      ))}
    </div>
  );
}

function buildNewLoopInput(baseCv: BaseCvProfile, name: string, roleTitle: string, isActive: boolean): Omit<ProfileLoop, 'id' | 'stats'> {
  return {
    name, roleTitles: [roleTitle || name], targetCountries: ['WORLDWIDE_REMOTE'], workModes: ['remote'],
    minSalaryUsd: 0, currency: 'USD', stretchMode: 'smart_restitch', autopilotMode: 'copilot', dreamThreshold: 92, dailyLimit: 10,
    visaSponsorshipNeeded: false, isActive, highlightedSkills: baseCv.skills.slice(0, 5),
    accentAngle: `Tailored ${name} narrative grounded in verified Base CV facts`,
  };
}

function AddProfileLoopForm({ baseCv, onCreate }: { baseCv: BaseCvProfile; onCreate: (input: Omit<ProfileLoop, 'id' | 'stats'>) => ProfileLoop | null }): ReactElement {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [startActive, setStartActive] = useState(true);
  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    if (onCreate(buildNewLoopInput(baseCv, cleanName, roleTitle.trim(), startActive))) {
      setName(''); setRoleTitle(''); setOpen(false);
    }
  };
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border-strong bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink hover:border-cobalt hover:text-cobalt">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Role Profile
      </button>
    );
  }
  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-cobalt/40 bg-surface-subtle p-3.5">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <input type="text" required aria-label="New role profile name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Profile name (e.g. Staff SRE)" className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none" />
        <input type="text" aria-label="New role target title" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Primary role title" className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 text-xs text-ink-secondary">
          <input type="checkbox" checked={startActive} onChange={(e) => setStartActive(e.target.checked)} />
          <span>Activate immediately</span>
        </label>
        <div className="flex gap-2">
          <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-ink-secondary">Cancel</button>
          <button type="submit" className="rounded-lg bg-cobalt-btn px-3 py-1 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">Create Profile</button>
        </div>
      </div>
    </form>
  );
}

function LoopRegionsWorkModes({ loop, onUpdate }: { loop: ProfileLoop; onUpdate: (patch: Partial<ProfileLoop>) => void }): ReactElement {
  const toggleMode = (mode: WorkArrangement): void => {
    const next = loop.workModes.includes(mode) ? loop.workModes.filter((m) => m !== mode) : [...loop.workModes, mode];
    if (next.length > 0) onUpdate({ workModes: next });
  };
  return (
    <div className="space-y-3">
      <GlobalLocationPicker selected={loop.targetCountries} onChange={(targetCountries) => { if (targetCountries.length > 0) onUpdate({ targetCountries }); }} label="Target Countries & Regions" />
      <div className="grid items-end gap-3 sm:grid-cols-2">
        <CurrencySelector value={loop.currency} onChange={(currency) => onUpdate({ currency })} />
        <label className="block space-y-1.5 text-xs font-medium text-ink-secondary">
          <span>Minimum Salary (annual)</span>
          <input type="number" min={0} step={1000} value={loop.minSalaryUsd} onChange={(e) => onUpdate({ minSalaryUsd: Math.max(0, Number.parseInt(e.target.value, 10) || 0) })} className="tabular-telemetry h-9 w-full rounded-md border border-border bg-canvas px-3 text-xs text-ink focus:border-cobalt focus:outline-none" />
        </label>
      </div>
      <div>
        <span className="text-xs font-medium text-ink-secondary">Work Modes</span>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {WORK_MODES.map((mode) => (
            <button key={mode} type="button" onClick={() => toggleMode(mode)} className={`rounded-md border px-2.5 py-1 text-xs font-medium capitalize ${loop.workModes.includes(mode) ? 'border-emerald bg-emerald-tint text-emerald' : 'border-border bg-canvas text-ink-secondary'}`}>{mode}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function LoopModeSelectors({ loop, onUpdate }: { loop: ProfileLoop; onUpdate: (patch: Partial<ProfileLoop>) => void }): ReactElement {
  return (
    <>
      <label className="space-y-1 text-xs font-medium text-ink-secondary">
        <span>Stretch Mode</span>
        <select value={loop.stretchMode} onChange={(e) => onUpdate({ stretchMode: e.target.value as StretchMode })} className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink">
          <option value="strict">Strict Match</option>
          <option value="smart_restitch">Smart Re-Stitch</option>
          <option value="stretch_pivot">Pivot Stretch</option>
        </select>
      </label>
      <label className="space-y-1 text-xs font-medium text-ink-secondary">
        <span>Autopilot Mode</span>
        <select value={loop.autopilotMode} onChange={(e) => onUpdate({ autopilotMode: e.target.value as AutopilotMode })} className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink">
          <option value="full_autopilot">Auto-Prep Packets</option>
          <option value="dream_review">Dream Hold ({loop.dreamThreshold}%+)</option>
          <option value="copilot">Copilot Only</option>
        </select>
      </label>
    </>
  );
}

function LoopConfigFields({ loop, onUpdate }: { loop: ProfileLoop; onUpdate: (patch: Partial<ProfileLoop>) => void }): ReactElement {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1 text-xs font-medium text-ink-secondary">
        <span>Loop Name</span>
        <input type="text" value={loop.name} onChange={(e) => onUpdate({ name: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-1.5 text-sm text-ink" />
      </label>
      <label className="space-y-1 text-xs font-medium text-ink-secondary">
        <span>Role Titles (comma-separated)</span>
        <input type="text" value={loop.roleTitles.join(', ')} onChange={(e) => onUpdate({ roleTitles: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink" />
      </label>
      <LoopModeSelectors loop={loop} onUpdate={onUpdate} />
      <label className="space-y-1 text-xs font-medium text-ink-secondary sm:col-span-2">
        <span>Highlighted Loop Skills (comma-separated)</span>
        <input type="text" value={loop.highlightedSkills.join(', ')} onChange={(e) => onUpdate({ highlightedSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink" />
      </label>
      <label className="space-y-1 text-xs font-medium text-ink-secondary sm:col-span-2">
        <span>CV Emphasis Angle</span>
        <input type="text" value={loop.accentAngle} onChange={(e) => onUpdate({ accentAngle: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink" />
      </label>
    </div>
  );
}

function LoopRestitchPreview({ baseCv, loop, sampleJob }: { baseCv: BaseCvProfile; loop: ProfileLoop; sampleJob: PortalJob | undefined }): ReactElement {
  const packet = useMemo(() => (sampleJob ? restitchCvForJob(baseCv, loop, sampleJob) : null), [baseCv, loop, sampleJob]);
  if (!packet || !sampleJob) return <p className="text-xs text-ink-tertiary">Add a job to preview live re-stitching.</p>;
  const topDiff = packet.bulletDiffs[0];
  return (
    <div className="space-y-2.5 rounded-xl border border-cobalt/30 bg-cobalt-tint/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />Live Role Loop Re-Stitch Preview ({sampleJob.company})
        </span>
        <bdi dir="ltr" className="tabular-telemetry rounded bg-emerald-tint px-2 py-0.5 text-xs font-semibold text-emerald">ATS {packet.atsCompatibilityScore}%</bdi>
      </div>
      <p className="text-sm font-semibold text-ink">{packet.tailoredHeadline}</p>
      <p className="text-xs leading-relaxed text-ink-secondary">{packet.tailoredSummary}</p>
      {topDiff ? (
        <div className="rounded-lg border border-border bg-surface p-3">
          <p className="text-xs font-medium text-emerald">Top Emphasized Bullet · {topDiff.groundedFactLabel}</p>
          <p className="mt-1 text-xs text-ink">{topDiff.restitchedBullet}</p>
        </div>
      ) : null}
    </div>
  );
}

function LoopStudioHeader({
  selectedLoop, canDelete, onToggle, onDelete,
}: {
  selectedLoop: ProfileLoop | undefined; canDelete: boolean; onToggle: (l: ProfileLoop) => void; onDelete?: ((l: ProfileLoop) => void) | undefined;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-sans text-base font-semibold text-ink">Role Loop Studio</h2>
      {selectedLoop ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onToggle(selectedLoop)} className={`rounded-full px-3 py-1 text-xs font-semibold ${selectedLoop.isActive ? 'bg-emerald-tint text-emerald' : 'bg-surface-subtle text-ink-secondary'}`}>
            {selectedLoop.isActive ? '● Loop Active' : 'Loop Paused'}
          </button>
          {onDelete ? (
            <button type="button" disabled={!canDelete} onClick={() => onDelete(selectedLoop)} title={canDelete ? 'Remove this saved role profile' : 'At least one profile is required'} className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-amber hover:text-ink disabled:cursor-not-allowed disabled:opacity-50">
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remove profile</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function LoopStudioPanel({
  baseCv, loops, jobs, profileLimit = 2, activeLimit = 1, onUpdateLoop, onCreateLoop, onDeleteLoop,
}: {
  baseCv: BaseCvProfile; loops: readonly ProfileLoop[]; jobs: readonly PortalJob[];
  profileLimit?: number; activeLimit?: number;
  onUpdateLoop: (loopId: string, patch: Partial<ProfileLoop>) => void;
  onCreateLoop?: (input: Omit<ProfileLoop, 'id' | 'stats'>) => ProfileLoop | null;
  onDeleteLoop?: (loopId: string) => void;
}): ReactElement {
  const [selectedId, setSelectedId] = useState(loops[0]?.id ?? '');
  const selectedLoop = loops.find((l) => l.id === selectedId) ?? loops[0];
  const showQuotaNote = loops.length >= profileLimit || loops.filter((l) => l.isActive).length >= activeLimit;
  const handleCreate = (input: Omit<ProfileLoop, 'id' | 'stats'>): ProfileLoop | null => {
    const created = onCreateLoop?.(input) ?? null;
    if (created) setSelectedId(created.id);
    return created;
  };
  const handleDelete = (loop: ProfileLoop): void => {
    if (loops.length <= 1 || !onDeleteLoop) return;
    const next = loops.find((l) => l.id !== loop.id);
    if (next) setSelectedId(next.id);
    onDeleteLoop(loop.id);
  };
  const sampleJob = selectedLoop ? (jobs.find((j) => j.matchedLoopId === selectedLoop.id) ?? jobs[0]) : undefined;
  return (
    <section aria-label="Role Loop Studio" className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <LoopStudioHeader selectedLoop={selectedLoop} canDelete={loops.length > 1} onToggle={(l) => onUpdateLoop(l.id, { isActive: !l.isActive })} onDelete={onDeleteLoop ? handleDelete : undefined} />
      {showQuotaNote ? <p role="status" className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-secondary">Free pilot includes up to {profileLimit} saved Role Profiles ({activeLimit} active loop at a time).</p> : null}
      {loops.length > 0 ? <LoopSelectorBar loops={loops} selectedId={selectedLoop?.id ?? ''} onSelect={setSelectedId} /> : <p className="text-sm text-ink-tertiary">No Role Loops configured yet.</p>}
      {onCreateLoop ? <AddProfileLoopForm baseCv={baseCv} onCreate={handleCreate} /> : null}
      {selectedLoop ? <><LoopConfigFields loop={selectedLoop} onUpdate={(patch) => onUpdateLoop(selectedLoop.id, patch)} /><LoopRegionsWorkModes loop={selectedLoop} onUpdate={(patch) => onUpdateLoop(selectedLoop.id, patch)} /><LoopRestitchPreview baseCv={baseCv} loop={selectedLoop} sampleJob={sampleJob} /></> : null}
    </section>
  );
}
