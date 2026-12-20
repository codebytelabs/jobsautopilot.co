'use client';

import type { AutopilotMode, ProfileLoop, StretchMode } from '@ja/core/types';
import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import { getPlan } from '../../lib/billing/plans';
import { CurrencySelector } from '../global-inputs/currency-selector';
import { GlobalLocationPicker } from '../global-inputs/global-location-picker';

const STRETCH_MODES: readonly [StretchMode, string][] = [['strict', 'Strict Match'], ['smart_restitch', 'Smart Re-Stitch'], ['stretch_pivot', 'Stretch Pivot']];
const AUTOPILOT_MODES: readonly [AutopilotMode, string][] = [['full_autopilot', 'Auto-Prep Packets'], ['dream_review', 'Dream Hold (92%+)'], ['copilot', 'Copilot Only']];

interface LoopFormDraft {
  name: string;
  roleTitlesRaw: string;
  countries: string[];
  currency: string;
  stretchMode: StretchMode;
  autopilotMode: AutopilotMode;
  minSalaryRaw: string;
}

const DEFAULT_DRAFT: LoopFormDraft = {
  name: '',
  roleTitlesRaw: '',
  countries: ['US', 'WORLDWIDE_REMOTE'],
  currency: 'USD',
  stretchMode: 'smart_restitch',
  autopilotMode: 'dream_review',
  minSalaryRaw: '140000',
};

function useEscapeClose(open: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);
}

function buildLoopPayload(draft: LoopFormDraft, baseSkills: readonly string[], isActive: boolean): Omit<ProfileLoop, 'id' | 'stats'> {
  const cleanName = draft.name.trim();
  const titles = draft.roleTitlesRaw.split(',').map((s) => s.trim()).filter(Boolean);
  const salary = Number.parseInt(draft.minSalaryRaw, 10);
  const skills = baseSkills.slice(0, 4);
  return {
    name: cleanName,
    roleTitles: titles.length > 0 ? titles : [cleanName],
    targetCountries: draft.countries.length > 0 ? draft.countries : ['WORLDWIDE_REMOTE'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: Number.isFinite(salary) && salary >= 0 ? salary : 0,
    currency: draft.currency.length === 3 ? draft.currency.toUpperCase() : 'USD',
    stretchMode: draft.stretchMode,
    autopilotMode: draft.autopilotMode,
    dreamThreshold: 92,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive,
    highlightedSkills: skills.length > 0 ? skills : ['Architecture'],
    accentAngle: `${cleanName} impact & verified delivery`,
  };
}

function LoopSelectFields(props: { draft: LoopFormDraft; onUpdate: (patch: Partial<LoopFormDraft>) => void }): ReactElement {
  const cls = 'mt-1 h-9 w-full rounded-md border border-border bg-surface-subtle px-2.5 text-xs text-ink';
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-xs font-medium text-ink-secondary">
        Stretch Mode
        <select value={props.draft.stretchMode} onChange={(e) => props.onUpdate({ stretchMode: e.target.value as StretchMode })} className={cls}>
          {STRETCH_MODES.map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-medium text-ink-secondary">
        Autopilot Mode
        <select value={props.draft.autopilotMode} onChange={(e) => props.onUpdate({ autopilotMode: e.target.value as AutopilotMode })} className={cls}>
          {AUTOPILOT_MODES.map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
      </label>
      <CurrencySelector value={props.draft.currency} onChange={(currency) => props.onUpdate({ currency })} label="Min Salary Currency" />
      <label className="block text-xs font-medium text-ink-secondary">
        Min Salary (annual)
        <input type="number" min={0} step={5000} value={props.draft.minSalaryRaw} onChange={(e) => props.onUpdate({ minSalaryRaw: e.target.value })} className={`tabular-telemetry ${cls}`} />
      </label>
    </div>
  );
}

function useLoopQuotaLimits(): { profilesLimit: number; activeLoopsLimit: number } {
  const entitlement = useOptionalEntitlement();
  const free = getPlan('aim_free');
  return {
    profilesLimit: entitlement?.snapshot.roleProfilesLimit ?? free.roleProfilesLimit,
    activeLoopsLimit: entitlement?.snapshot.activeLoopsLimit ?? free.activeLoopsLimit,
  };
}

function resolveLimitNotice(atProfileCap: boolean, atActiveCap: boolean, profilesLimit: number, activeLoopsLimit: number): string | null {
  if (atProfileCap) return `Free pilot includes up to ${profilesLimit} saved Role Profiles (${activeLoopsLimit} active loop at a time).`;
  if (atActiveCap) return `Your ${activeLoopsLimit} active loop is already running — this new profile will be saved paused.`;
  return null;
}

function NewLoopForm(props: {
  draft: LoopFormDraft; error: string | null; atProfileCap: boolean; atActiveCap: boolean;
  profilesLimit: number; activeLoopsLimit: number;
  onUpdate: (patch: Partial<LoopFormDraft>) => void; onSubmit: (event: FormEvent) => void; onCancel: () => void;
}): ReactElement {
  const cls = 'mt-1 h-9 w-full rounded-md border border-border bg-surface-subtle px-3 text-sm text-ink placeholder:text-ink-tertiary';
  const limitNote = resolveLimitNotice(props.atProfileCap, props.atActiveCap, props.profilesLimit, props.activeLoopsLimit);
  return (
    <form onSubmit={props.onSubmit} className="mt-4 space-y-4">
      {limitNote ? <p role="status" className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-secondary">{limitNote}</p> : null}
      <label className="block text-xs font-medium text-ink-secondary">Name<input required placeholder="e.g. Staff Distributed Systems Engineer" value={props.draft.name} onChange={(e) => props.onUpdate({ name: e.target.value })} className={cls} /></label>
      <label className="block text-xs font-medium text-ink-secondary">Role Titles (comma-separated)<input placeholder="e.g. Staff Backend Engineer, Principal Platform Engineer" value={props.draft.roleTitlesRaw} onChange={(e) => props.onUpdate({ roleTitlesRaw: e.target.value })} className={cls} /></label>
      <GlobalLocationPicker selected={props.draft.countries} onChange={(countries) => props.onUpdate({ countries: countries.length > 0 ? countries : props.draft.countries })} label="Target Countries & Regions" />
      <LoopSelectFields draft={props.draft} onUpdate={props.onUpdate} />
      {props.error ? <p className="text-xs font-medium text-crimson">{props.error}</p> : null}
      <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
        <button type="button" onClick={props.onCancel} className="h-9 rounded-md border border-border px-3 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink">Cancel</button>
        <button type="submit" disabled={props.atProfileCap} className="h-9 rounded-md bg-cobalt-btn px-4 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-45">{props.atActiveCap ? 'Save Paused Role Loop' : 'Create Role Loop'}</button>
      </div>
    </form>
  );
}

export function NewLoopModal(props: { open: boolean; onClose: () => void }): ReactElement | null {
  const { createLoop, state } = useAutopilot();
  const { profilesLimit, activeLoopsLimit } = useLoopQuotaLimits();
  const atProfileCap = state.loops.length >= profilesLimit;
  const atActiveCap = state.loops.filter((l) => l.isActive).length >= activeLoopsLimit;
  const [draft, setDraft] = useState<LoopFormDraft>(DEFAULT_DRAFT);
  const [error, setError] = useState<string | null>(null);
  useEscapeClose(props.open, props.onClose);
  if (!props.open) return null;

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!draft.name.trim()) { setError('Please enter a Role Loop name.'); return; }
    if (atProfileCap) {
      setError(`Free pilot includes up to ${profilesLimit} saved Role Profiles (${activeLoopsLimit} active loop at a time).`);
      window.dispatchEvent(new CustomEvent('ja:quota-blocked', { detail: { error: 'ROLE_PROFILE_LIMIT_EXCEEDED', used: state.loops.length, limit: profilesLimit, sourceAction: 'new_loop_modal' } }));
      return;
    }
    const created = createLoop(buildLoopPayload(draft, state.baseCv.skills, !atActiveCap));
    if (!created) { setError(`Free pilot includes up to ${profilesLimit} saved Role Profiles (${activeLoopsLimit} active loop at a time).`); return; }
    setDraft(DEFAULT_DRAFT); setError(null); props.onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 py-8">
      <button type="button" aria-label="Dismiss modal" tabIndex={-1} onClick={props.onClose} className="fixed inset-0 bg-canvas/75 backdrop-blur-sm" />
      <dialog open role="dialog" aria-modal="true" aria-labelledby="new-loop-modal-title" className="relative z-10 mx-auto my-auto max-h-[calc(100dvh-4rem)] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-surface p-6 text-ink shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div><h2 id="new-loop-modal-title" className="font-sans text-base font-semibold tracking-tight text-ink">Create New Role Loop</h2><p className="mt-1 text-xs text-ink-secondary">Target a new role track across regions using your existing Base CV.</p></div>
          <button type="button" onClick={props.onClose} aria-label="Close modal" className="rounded-md p-1.5 text-ink-tertiary hover:bg-surface-subtle hover:text-ink"><X className="size-4" aria-hidden="true" /></button>
        </div>
        <NewLoopForm draft={draft} error={error} atProfileCap={atProfileCap} atActiveCap={atActiveCap} profilesLimit={profilesLimit} activeLoopsLimit={activeLoopsLimit} onUpdate={(patch) => setDraft((p) => ({ ...p, ...patch }))} onSubmit={handleSubmit} onCancel={props.onClose} />
      </dialog>
    </div>
  );
}