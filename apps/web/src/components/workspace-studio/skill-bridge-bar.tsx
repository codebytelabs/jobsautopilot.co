'use client';

import { detectSkillBridges } from '@ja/core/tailoring';
import type { BaseCvProfile, PortalJob } from '@ja/core/types';
import { Plus } from 'lucide-react';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

export interface SkillBridgeBarProps {
  baseCv: BaseCvProfile;
  job: PortalJob;
}

function MissingSkillAction({ skill }: { skill: string }): ReactElement {
  const { confirmSkillIntoBaseCv } = useAutopilot();
  const label = `I have ${skill} — Add to CV`;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        confirmSkillIntoBaseCv(skill);
      }}
      className="inline-flex items-center gap-1 rounded-md border border-cobalt-border bg-cobalt-tint px-2 py-0.5 text-[11px] font-semibold text-cobalt transition-colors hover:bg-cobalt/10"
    >
      <Plus className="size-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function SkillBridgeBar({ baseCv, job }: SkillBridgeBarProps): ReactElement | null {
  const { matched, missing } = detectSkillBridges(baseCv, job);
  const gapSkills = missing.slice(0, 2);
  if (matched.length === 0 && gapSkills.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      {matched.length > 0 ? (
        <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
          {matched.length} verified skill{matched.length === 1 ? '' : 's'} match
        </span>
      ) : null}
      {gapSkills.map((entry) => (
        <MissingSkillAction key={entry.skill} skill={entry.skill} />
      ))}
    </div>
  );
}