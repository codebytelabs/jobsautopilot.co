'use client';

import { detectSkillBridges } from '@ja/core/tailoring';
import type { BaseCvProfile, PortalJob } from '@ja/core/types';
import { Plus } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { SkillAttestationDialog } from '../cv-studio/skill-attestation-dialog';

export interface SkillBridgeBarProps {
  baseCv: BaseCvProfile;
  job: PortalJob;
}

function MissingSkillAction({ skill, onRequest }: { skill: string; onRequest: (skill: string) => void }): ReactElement {
  const label = `I have ${skill} — Add to CV`;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onRequest(skill);
      }}
      className="inline-flex items-center gap-1 rounded-md border border-cobalt-border bg-cobalt-tint px-2 py-0.5 text-[11px] font-semibold text-cobalt transition-colors hover:bg-cobalt/10"
    >
      <Plus className="size-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function SkillBridgeBar({ baseCv, job }: SkillBridgeBarProps): ReactElement | null {
  const { confirmSkillIntoBaseCv } = useAutopilot();
  const [pendingSkill, setPendingSkill] = useState<string | null>(null);
  const { matched, missing } = detectSkillBridges(baseCv, job);
  const gapSkills = missing.slice(0, 2);
  if (matched.length === 0 && gapSkills.length === 0) return null;
  const handleConfirm = (skill: string): void => {
    confirmSkillIntoBaseCv(skill);
    setPendingSkill(null);
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {matched.length > 0 ? (
        <span className="rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
          {matched.length} verified skill{matched.length === 1 ? '' : 's'} match
        </span>
      ) : null}
      {gapSkills.map((entry) => (
        <MissingSkillAction key={entry.skill} skill={entry.skill} onRequest={setPendingSkill} />
      ))}
      <SkillAttestationDialog skill={pendingSkill} onCancel={() => setPendingSkill(null)} onConfirm={handleConfirm} />
    </div>
  );
}