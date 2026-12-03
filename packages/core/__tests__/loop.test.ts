import { describe, expect, it } from 'vitest';
import { decideExport, tailorSse } from '../src/tailoring/index';
import {
  auditScore,
  canTailor,
  cohortAverage,
  nextApplicationStatus,
  visaGuidance,
} from '../src/product/loop';

describe('product loop', () => {
  it('streams the five tailor stages and then complete', () => {
    const body = tailorSse('run-1');
    const stages = [
      'stage_1_jd_dissect',
      'stage_2_truth_select',
      'stage_3_fact_audit',
      'stage_4_typst_compile',
      'stage_5_ats_qa',
      'complete',
    ];
    let cursor = 0;
    for (const stage of stages) {
      const found = body.indexOf(`event: ${stage}`, cursor);
      expect(found).toBeGreaterThanOrEqual(cursor);
      cursor = found + 1;
    }
  });

  it('blocks an unverified export and allows a confirmed one', () => {
    const blocked = decideExport([{ verified: false, truthNodeIds: ['node-1'], factStatus: 'confirmed' }]);
    const allowed = decideExport([{ verified: true, truthNodeIds: ['node-1'], factStatus: 'confirmed' }]);
    expect(blocked.httpStatus).toBe(422);
    expect(blocked.code).toBe('EXPORT_BLOCKED_UNVERIFIED_CLAIM');
    expect(allowed.allowed).toBe(true);
  });

  it('caps the free plan at 3 tailors and hides cohorts under 5', () => {
    expect(canTailor(2, 'free')).toBe(true);
    expect(canTailor(3, 'free')).toBe(false);
    expect(cohortAverage([1, 2, 3, 4])).toBeNull();
    expect(cohortAverage([1, 2, 3, 4, 5])).toBe(3);
  });

  it('moves an application only when the person submits', () => {
    expect(nextApplicationStatus('draft', 'submit')).toBe('draft');
    expect(nextApplicationStatus('approved', 'submit')).toBe('submitted');
    expect(visaGuidance('SG', false)).toContain('COMPASS');
    expect(auditScore([true, false, true])).toBe(2);
  });
});
