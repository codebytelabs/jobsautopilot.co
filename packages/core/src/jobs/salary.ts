export type SalaryPeriod = 'year' | 'month' | 'hour' | 'lpa';

export interface SalaryInput {
  amount: number;
  period: SalaryPeriod;
  currency: string;
  originalText: string;
  hoursPerMonth?: number;
}

export interface NormalizedSalary {
  originalText: string;
  monthlyLocal: number;
  monthlyMinor: number;
  usdMonthly: number;
}

const MINOR_UNITS: Readonly<Record<string, number>> = {
  USD: 100,
  INR: 100,
  SGD: 100,
  GBP: 100,
  EUR: 100,
  AUD: 100,
  AED: 100,
};

export function normalizeSalary(
  input: SalaryInput,
  fxToUsd: Readonly<Record<string, number>>,
): NormalizedSalary {
  const monthlyLocal = monthlyAmount(input);
  const rate = fxToUsd[input.currency];
  if (rate === undefined) throw new Error(`Missing FX rate for ${input.currency}`);
  const minor = MINOR_UNITS[input.currency] ?? 100;
  return {
    originalText: input.originalText,
    monthlyLocal,
    monthlyMinor: Math.round(monthlyLocal * minor),
    usdMonthly: Math.round(monthlyLocal * rate * 100) / 100,
  };
}

function monthlyAmount(input: SalaryInput): number {
  if (input.period === 'month') return input.amount;
  if (input.period === 'year') return input.amount / 12;
  if (input.period === 'lpa') return (input.amount * 100_000) / 12;
  return input.amount * (input.hoursPerMonth ?? 160);
}
