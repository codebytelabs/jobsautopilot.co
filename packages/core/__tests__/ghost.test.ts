import { describe, expect, it } from 'vitest';
import { scoreGhost, type GhostInput } from '../src/jobs/ghost';

describe('ghost risk', () => {
  it('rates a reposted evergreen posting as high risk', () => {
    const result = scoreGhost(base({ ageDays: 70, repostCount: 3, text: 'Always hiring talent pool' }));
    expect(result.risk).toBe('high');
    expect(result.penalty).toBe(-20);
    expect(result.reasons[0]).toBe('High ghost-job risk signals');
    expect(result.reasons.join(' ')).not.toMatch(/fake jobs/i);
  });

  it('rates a fresh direct ATS posting with salary as low risk', () => {
    const result = scoreGhost(
      base({ hasSalary: true, hasHiringManager: true, directAtsUpdatedDays: 1, specificity: 0.8 }),
    );
    expect(result.risk).toBe('low');
    expect(result.penalty).toBe(0);
  });
});

function base(overrides: Partial<GhostInput>): GhostInput {
  return {
    ageDays: 2,
    repostCount: 0,
    aggregatorOnly: false,
    text: 'Backend engineer for the payments team',
    specificity: 0.2,
    hasSalary: false,
    hasHiringManager: false,
    directAtsUpdatedDays: null,
    hasReplyTelemetry: false,
    ...overrides,
  };
}
