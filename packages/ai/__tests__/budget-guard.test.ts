import { describe, expect, it } from 'vitest';

import {
  assertWithinBudget,
  BudgetExceededError,
  DAILY_CAP_USD,
  PER_CALL_CEILING_USD,
} from '../src/budget-guard';

describe('budget guard', () => {
  it('allows Aim Free spend up to the daily cap and the per-call ceiling', () => {
    expect(DAILY_CAP_USD.aim_free).toBe(0.25);
    expect(DAILY_CAP_USD.sprint).toBe(2);
    expect(DAILY_CAP_USD.pro).toBe(2);
    expect(PER_CALL_CEILING_USD).toBe(0.12);
    expect(() =>
      assertWithinBudget({ plan: 'aim_free', spentTodayUsd: 0.2, callCostUsd: 0.05 }),
    ).not.toThrow();
    expect(() =>
      assertWithinBudget({ plan: 'aim_free', spentTodayUsd: 0, callCostUsd: 0.12 }),
    ).not.toThrow();
    expect(() =>
      assertWithinBudget({ plan: 'sprint', spentTodayUsd: 1.88, callCostUsd: 0.12 }),
    ).not.toThrow();
    expect(() =>
      assertWithinBudget({ plan: 'pro', spentTodayUsd: 1.88, callCostUsd: 0.12 }),
    ).not.toThrow();
  });

  it('throws BudgetExceededError past the daily cap', () => {
    expect.assertions(3);
    try {
      assertWithinBudget({ plan: 'aim_free', spentTodayUsd: 0.2, callCostUsd: 0.06 });
    } catch (error) {
      expect(error).toBeInstanceOf(BudgetExceededError);
      const budget = error as BudgetExceededError;
      expect(budget.scope).toBe('daily');
      expect(budget.limitUsd).toBe(0.25);
    }
  });

  it('throws BudgetExceededError past the per-call ceiling for Sprint and Pro', () => {
    expect.assertions(4);
    try {
      assertWithinBudget({ plan: 'sprint', spentTodayUsd: 0, callCostUsd: 0.13 });
    } catch (error) {
      expect(error).toBeInstanceOf(BudgetExceededError);
      const budget = error as BudgetExceededError;
      expect(budget.scope).toBe('per_call');
      expect(budget.limitUsd).toBe(0.12);
    }
    expect(() =>
      assertWithinBudget({ plan: 'pro', spentTodayUsd: 0, callCostUsd: 0.13 }),
    ).toThrow(BudgetExceededError);
  });
});
