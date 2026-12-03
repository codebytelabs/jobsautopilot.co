import { describe, expect, it } from 'vitest';
import { normalizeSalary } from '../src/jobs/salary';

const FX = { INR: 0.012, USD: 1 } as const;

describe('salary normalizer', () => {
  it('converts 24 LPA into 200,000 INR per month', () => {
    const salary = normalizeSalary(
      { amount: 24, period: 'lpa', currency: 'INR', originalText: '24 LPA' },
      FX,
    );
    expect(salary.originalText).toBe('24 LPA');
    expect(salary.monthlyLocal).toBe(200_000);
    expect(salary.monthlyMinor).toBe(20_000_000);
    expect(salary.usdMonthly).toBe(2_400);
  });
});
