'use client';

import type { OpenEndedIntent } from '@ja/core/types';
import { Compass } from 'lucide-react';
import { useId, type ReactElement } from 'react';

export interface OpenIntentBoxProps {
  value: string;
  onChange: (text: string) => void;
  parsedIntent?: OpenEndedIntent | null;
  onApplySignals?: () => void;
}

interface SignalChip {
  key: string;
  label: string;
  tone: 'cobalt' | 'emerald' | 'amber' | 'neutral';
}

const TONE_CLASSES: Record<SignalChip['tone'], string> = {
  cobalt: 'border-cobalt/40 bg-cobalt-tint text-cobalt',
  emerald: 'border-emerald/40 bg-emerald-tint text-emerald',
  amber: 'border-amber/40 bg-amber-tint text-amber',
  neutral: 'border-border bg-surface-subtle text-ink-secondary',
};

function collectSignalChips(intent: OpenEndedIntent | null | undefined): SignalChip[] {
  if (!intent) return [];
  const chips: SignalChip[] = [];
  for (const role of intent.parsedRoles) chips.push({ key: `role-${role}`, label: `Role: ${role}`, tone: 'cobalt' });
  for (const loc of intent.parsedLocations) chips.push({ key: `loc-${loc}`, label: `Place: ${loc}`, tone: 'emerald' });
  for (const skill of intent.parsedSkills) chips.push({ key: `skill-${skill}`, label: `Skill: ${skill}`, tone: 'neutral' });
  if (intent.remotePreference) chips.push({ key: 'remote-pref', label: `Mode: ${intent.remotePreference}`, tone: 'cobalt' });
  if (intent.visaRequired) chips.push({ key: 'visa-req', label: 'Visa Sponsorship Needed', tone: 'emerald' });
  for (const excl of intent.excludedTerms) chips.push({ key: `excl-${excl}`, label: `Avoid: ${excl}`, tone: 'amber' });
  return chips;
}

function SignalChipList({ chips }: { chips: readonly SignalChip[] }): ReactElement | null {
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5" role="list" aria-label="Detected career intent signals">
      {chips.map((chip) => (
        <span
          key={chip.key}
          role="listitem"
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${TONE_CLASSES[chip.tone]}`}
        >
          {chip.label}
        </span>
      ))}
    </div>
  );
}

export function OpenIntentBox({
  value,
  onChange,
  parsedIntent,
  onApplySignals,
}: OpenIntentBoxProps): ReactElement {
  const textareaId = useId();
  const chips = collectSignalChips(parsedIntent);

  return (
    <div className="space-y-1.5 rounded-xl border border-border bg-surface p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={textareaId} className="flex items-center gap-1.5 text-xs font-medium text-ink">
          <Compass className="size-3.5 text-cobalt" aria-hidden="true" />
          <span>Open-Ended Career Intent (Optional)</span>
        </label>
        {onApplySignals && (
          <button
            type="button"
            onClick={onApplySignals}
            disabled={chips.length === 0 && value.trim().length === 0}
            className="rounded-md border border-cobalt/40 bg-cobalt-tint px-2.5 py-1 text-xs font-medium text-cobalt transition-colors hover:bg-cobalt/15 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Apply Signals
          </button>
        )}
      </div>
      <textarea
        id={textareaId}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Tell us in your own words what roles, countries/cities, remote setup, skills, visa needs, or industries to target or avoid..."
        className="min-h-[72px] w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-start text-xs leading-relaxed text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none"
      />
      <SignalChipList chips={chips} />
    </div>
  );
}
