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
  downloadsLimit: number;
  roleProfilesLimit: number;
  activeLoopsLimit: number;
  autopilotTrialDays: number | null;
  aiNormalizeLimit: number;
  aiPolishLimit: number;
  durationDays: number | null;
  stripeMode: StripeCheckoutMode | null;
  neverAutoRenew: boolean;
  description: string;
};

export const PLANS: Record<PlanId, PlanDefinition> = {
  aim_free: {
    id: 'aim_free',
    label: 'Free Explorer',
    priceUsdCents: 0,
    priceInrPaise: null,
    tailoredCvsPerMonth: 3,
    downloadsLimit: 3,
    roleProfilesLimit: 2,
    activeLoopsLimit: 1,
    autopilotTrialDays: 7,
    aiNormalizeLimit: 2,
    aiPolishLimit: 3,
    durationDays: null,
    stripeMode: null,
    neverAutoRenew: true,
    description: '3 combined PDF/DOCX downloads (CV & cover letter), 2 saved Role Profiles, 1 active prep loop during a 7-day trial. Print, preview & copy stay free.',
  },
  starter_monthly: {
    id: 'starter_monthly',
    label: 'Starter / Grad & PPP',
    priceUsdCents: 1200,
    priceInrPaise: 39_900,
    tailoredCvsPerMonth: 35,
    downloadsLimit: 50,
    roleProfilesLimit: 3,
    activeLoopsLimit: 2,
    autopilotTrialDays: null,
    aiNormalizeLimit: 35,
    aiPolishLimit: 100,
    durationDays: null,
    stripeMode: 'subscription',
    neverAutoRenew: false,
    description: '50 exports/mo, 3 Role Profiles, parallel discovery & prep loops. Cancel in one step.',
  },
  sprint_30d: {
    id: 'sprint_30d',
    label: '30-Day Sprint',
    priceUsdCents: 3900,
    priceInrPaise: 129_900,
    tailoredCvsPerMonth: 120,
    downloadsLimit: 120,
    roleProfilesLimit: 5,
    activeLoopsLimit: 5,
    autopilotTrialDays: null,
    aiNormalizeLimit: 120,
    aiPolishLimit: 300,
    durationDays: 30,
    stripeMode: 'payment',
    neverAutoRenew: true,
    description: '120 exports over 30 days. 5 parallel loops, zero auto-renew.',
  },
  pass_90d: {
    id: 'pass_90d',
    label: '90-Day Pass',
    priceUsdCents: 7900,
    priceInrPaise: 249_900,
    tailoredCvsPerMonth: 360,
    downloadsLimit: 360,
    roleProfilesLimit: 5,
    activeLoopsLimit: 5,
    autopilotTrialDays: null,
    aiNormalizeLimit: 360,
    aiPolishLimit: 900,
    durationDays: 90,
    stripeMode: 'payment',
    neverAutoRenew: true,
    description: '360 exports over 90 days. 5 parallel loops, zero auto-renew.',
  },
  pro_monthly: {
    id: 'pro_monthly',
    label: 'Pro Monthly',
    priceUsdCents: 2900,
    priceInrPaise: 99_900,
    tailoredCvsPerMonth: 75,
    downloadsLimit: 150,
    roleProfilesLimit: 5,
    activeLoopsLimit: 5,
    autopilotTrialDays: null,
    aiNormalizeLimit: 150,
    aiPolishLimit: 400,
    durationDays: null,
    stripeMode: 'subscription',
    neverAutoRenew: false,
    description: '150 exports/mo, 5 parallel loops. Pause or cancel in one step.',
  },
  career_radar: {
    id: 'career_radar',
    label: 'Career Radar',
    priceUsdCents: 500,
    priceInrPaise: null,
    tailoredCvsPerMonth: 3,
    downloadsLimit: 3,
    roleProfilesLimit: 2,
    activeLoopsLimit: 1,
    autopilotTrialDays: null,
    aiNormalizeLimit: 5,
    aiPolishLimit: 10,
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
