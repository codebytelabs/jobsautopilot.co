/**
 * ESTIMATE tax/CPF rates — keep equal to
 * services/engine/app/career/tax_constants.py
 */

export const CURRENCIES = [
  'USD',
  'GBP',
  'EUR',
  'SGD',
  'AUD',
  'INR',
  'AED',
  'SAR',
] as const;

export type OfferCurrency = (typeof CURRENCIES)[number];

export const INCOME_TAX_ESTIMATE: Record<OfferCurrency, number> = {
  USD: 0.28,
  GBP: 0.32,
  EUR: 0.35,
  SGD: 0.11,
  AUD: 0.33,
  INR: 0.3,
  AED: 0,
  SAR: 0,
};

export const CPF_EMPLOYEE_ESTIMATE_SGD = 0.2;

export const RSU_VEST_YEARS = 4;

export type OfferInputs = {
  currency: OfferCurrency;
  base: number;
  bonus: number;
  signOn: number;
  rsu4yr: number;
};

export type OfferNetRow = {
  currency: OfferCurrency;
  annualGrossEstimate: number;
  annualNetEstimate: number;
  incomeTaxEstimateLabel: string;
  cpfEmployeeEstimateLabel: string;
};

export function annualGross(base: number, bonus: number, signOn: number, rsu4yr: number): number {
  return base + bonus + signOn + rsu4yr / RSU_VEST_YEARS;
}

export function yearlyNetEstimate(input: OfferInputs): OfferNetRow {
  const gross = annualGross(input.base, input.bonus, input.signOn, input.rsu4yr);
  const taxRate = INCOME_TAX_ESTIMATE[input.currency];
  const cpfRate = input.currency === 'SGD' ? CPF_EMPLOYEE_ESTIMATE_SGD : 0;
  const net = gross * (1 - taxRate - cpfRate);
  return {
    currency: input.currency,
    annualGrossEstimate: round2(gross),
    annualNetEstimate: round2(net),
    incomeTaxEstimateLabel: `ESTIMATE_${Math.round(taxRate * 100)}pct`,
    cpfEmployeeEstimateLabel: cpfRate ? `ESTIMATE_CPF_${Math.round(cpfRate * 100)}pct` : 'none',
  };
}

export function compareOffers(inputs: OfferInputs[]): OfferNetRow[] {
  return inputs.slice(0, 3).map((row) => yearlyNetEstimate(row));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}