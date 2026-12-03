export const TAILOR_STAGES = [
  'stage_1_jd_dissect',
  'stage_2_truth_select',
  'stage_3_fact_audit',
  'stage_4_typst_compile',
  'stage_5_ats_qa',
  'complete',
] as const;

export type TailorStage = (typeof TAILOR_STAGES)[number];

export function tailorSse(runId: string): string {
  return TAILOR_STAGES.map((stage) => frame(runId, stage)).join('');
}

function frame(runId: string, stage: TailorStage): string {
  return `event: ${stage}\ndata: ${JSON.stringify({ run_id: runId, stage })}\n\n`;
}
