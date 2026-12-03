'use client';

import { TAILOR_STAGES, type TailorStage } from '@ja/core/tailoring';
import type { ReactElement } from 'react';

const STAGE_LABELS: Record<TailorStage, string> = {
  stage_1_jd_dissect: 'Dissect job description',
  stage_2_truth_select: 'Select verified facts',
  stage_3_fact_audit: 'Audit claims',
  stage_4_typst_compile: 'Compile document',
  stage_5_ats_qa: 'ATS structure check',
  complete: 'Ready for your review',
};

export interface TailoringTheaterSseProps {
  completedStages: readonly TailorStage[];
}

export function TailoringTheaterSse({ completedStages }: TailoringTheaterSseProps): ReactElement {
  return (
    <ol
      aria-label="Tailoring pipeline"
      className="space-y-2 border-b border-border pb-4"
      data-testid="tailor-stage-rail"
    >
      {TAILOR_STAGES.map((stage) => {
        const done = completedStages.includes(stage);
        const active = completedStages.at(-1) === stage;
        return (
          <li
            key={stage}
            data-stage={stage}
            data-done={done ? 'true' : 'false'}
            className="flex items-center gap-2 text-sm"
          >
            <span
              aria-hidden="true"
              className={
                done
                  ? 'size-2 rounded-full bg-signal-emerald'
                  : 'size-2 rounded-full border border-border bg-canvas'
              }
            />
            <span className={active ? 'font-medium text-ink' : 'text-ink-secondary'}>
              {STAGE_LABELS[stage]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}