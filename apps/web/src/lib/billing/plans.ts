export const PLAN_IDS = [
  'aim_free',
  'starter_monthly',
  'sprint_30d',
  'pass_90d',
  'pro_monthly',
  'career_radar',
] as const;

export type PlanId = (typeof PLAN_IDS)[number];

export type StripeCheckoutMode = 'payment' | 'subscription';

export type PlanDefinition = {
  id: PlanId;
  label: string;
  priceUsdCents: number;
  priceInrPaise: number | null;
  tailoredCvsPerMonth: number;
  durationDays: number | null;
  stripeMode: StripeCheckoutMode | null;
  neverAutoRenew: boolean;
  description: string;
};

export const PLANS: Record<PlanId, PlanDefinition> = {
  aim_free: {
    id: 'aim_free',
    label: 'Aim Free',
    priceUsdCents: 0,
    priceInrPaise: null,
    tailoredCvsPerMonth: 3,
    durationDays: null,
    stripeMode: null,
    neverAutoRenew: true,
    description: 'Truth Ledger, scored jobs, 3 tailored CVs per month.',
  },
  starter_monthly: {
    id: 'starter_monthly',
    label: 'Starter / Grad & PPP',
    priceUsdCents: 1200,
    priceInrPaise: 39_900,
    tailoredCvsPerMonth: 35,
    durationDays: null,
    stripeMode: 'subscription',
    neverAutoRenew: false,
    description: '35 tailored CVs per month, grad & PPP friendly. Cancel in one step.',
  },
  sprint_30d: {
    id: 'sprint_30d',
    label: '30-Day Sprint',
    priceUsdCents: 3900,
    priceInrPaise: 129_900,
    tailoredCvsPerMonth: 120,
    durationDays: 30,
    stripeMode: 'payment',
    neverAutoRenew: true,
    description: 'One-time access for 30 days. No subscription.',
  },
  pass_90d: {
    id: 'pass_90d',
    label: '90-Day Pass',
    priceUsdCents: 7900,
    priceInrPaise: null,
    tailoredCvsPerMonth: 360,
    durationDays: 90,
    stripeMode: 'payment',
    neverAutoRenew: true,
    description: 'One-time access for 90 days. No subscription.',
  },
  pro_monthly: {
    id: 'pro_monthly',
    label: 'Pro Monthly',
    priceUsdCents: 2900,
    priceInrPaise: null,
    tailoredCvsPerMonth: 75,
    durationDays: null,
    stripeMode: 'subscription',
    neverAutoRenew: false,
    description: '75 tailored CVs per month. Pause or cancel in one step.',
  },
  career_radar: {
    id: 'career_radar',
    label: 'Career Radar',
    priceUsdCents: 500,
    priceInrPaise: null,
    tailoredCvsPerMonth: 3,
    durationDays: null,
    stripeMode: 'subscription',
    neverAutoRenew: false,
    description: 'Dream-company alerts and quarterly Truth refresh.',
  },
};

export const CAREER_RADAR_YEARLY_USD_CENTS = 4900;

export function isPlanId(value: string): value is PlanId {
  return (PLANS as Record<string, PlanDefinition>)[value] !== undefined;
}

export function getPlan(planId: PlanId): PlanDefinition {
  return PLANS[planId];
}

export function planShowsExpiryBadge(planId: PlanId): boolean {
  return planId === 'sprint_30d' || planId === 'pass_90d';
}