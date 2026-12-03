export type BudgetPlan = 'aim_free' | 'sprint' | 'pro';
export type BudgetScope = 'daily' | 'per_call';

export const PER_CALL_CEILING_USD = 0.12;

export const DAILY_CAP_USD: Readonly<Record<BudgetPlan, number>> = {
  aim_free: 0.25,
  sprint: 2,
  pro: 2,
};

const MICRO = 1_000_000;

export class BudgetExceededError extends Error {
  readonly scope: BudgetScope;
  readonly limitUsd: number;
  readonly attemptedUsd: number;

  constructor(scope: BudgetScope, limitUsd: number, attemptedUsd: number) {
    super(`Budget exceeded (${scope})`);
    this.name = 'BudgetExceededError';
    this.scope = scope;
    this.limitUsd = limitUsd;
    this.attemptedUsd = attemptedUsd;
  }
}

export interface BudgetCheck {
  readonly plan: BudgetPlan;
  readonly spentTodayUsd: number;
  readonly callCostUsd: number;
}

export function assertWithinBudget(input: BudgetCheck): void {
  const call = usdToMicro(input.callCostUsd);
  if (call > usdToMicro(PER_CALL_CEILING_USD)) {
    throw new BudgetExceededError('per_call', PER_CALL_CEILING_USD, input.callCostUsd);
  }
  const cap = DAILY_CAP_USD[input.plan];
  const spent = usdToMicro(input.spentTodayUsd) + call;
  if (spent > usdToMicro(cap)) {
    throw new BudgetExceededError('daily', cap, input.spentTodayUsd + input.callCostUsd);
  }
}

export function usdToMicro(usd: number): number {
  return Math.round(usd * MICRO);
}
