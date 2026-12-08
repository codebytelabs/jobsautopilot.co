'use client';

import {
  projectV2ToLegacyBaseCv,
  upgradeBaseCvToV2,
  type BaseCvProfile,
  type CvProfileV2,
} from '@ja/core/types';
import { CheckCircle2 } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { CvV2SectionEditor } from '../cv-studio/cv-v2-section-editor';

export function BaseCvEditor({
  baseCv,
  onUpdate,
}: {
  baseCv: BaseCvProfile;
  onUpdate: (patch: Partial<BaseCvProfile>) => void;
}): ReactElement {
  const v2 = useMemo(() => upgradeBaseCvToV2(baseCv), [baseCv]);
  const handleV2Change = (nextV2: CvProfileV2): void => {
    onUpdate(projectV2ToLegacyBaseCv(nextV2));
  };
  return (
    <section aria-label="Master Base CV Editor" className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-sans text-base font-semibold text-ink">Master Base CV</h2>
          <p className="text-xs text-ink-tertiary">{baseCv.sourceFileName || 'Canonical V2 Profile'}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-medium text-emerald">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Synced to Loops</span>
        </span>
      </div>
      <CvV2SectionEditor v2={v2} onChange={handleV2Change} />
    </section>
  );
}
