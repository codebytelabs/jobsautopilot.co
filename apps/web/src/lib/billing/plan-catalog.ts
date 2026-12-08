import { isPlanId, PLANS, type PlanId } from './plans';

export interface PlanCatalogEntry {
  sku: string;
  planId: PlanId;
  label: string;
  priceUsdCents: number;
  priceInrPaise: number | null;
  neverAutoRenew: boolean;
  loopLimit: number;
  roleProfilesLimit: number;
  downloadsLimit: number;
  autopilotTrialDays: number | null;
  tailoredCvsPerMonth: number;
  durationDays: number | null;
}

export interface UpgradeOptionView {
  sku: string;
  planId: PlanId;
  label: string;
  priceUsdCents: number;
  priceInrPaise: number | null;
  neverAutoRenew: boolean;
  downloadsLimit: number;
  roleProfilesLimit: number;
  activeLoopsLimit: number;
}

const SKU_ALIASES: Record<string, PlanId> = {
  free: 'aim_free',
  starter_monthly_12: 'starter_monthly',
  sprint_30d_39: 'sprint_30d',
  sprint_90d_79: 'pass_90d',
  pro_monthly_29: 'pro_monthly',
};

function makeEntry(
  sku: string,
  planId: PlanId,
  priceInrPaise: number | null,
  loopLimit: number,
): PlanCatalogEntry {
  const plan = PLANS[planId];
  return {
    sku,
    planId,
    label: plan.label,
    priceUsdCents: plan.priceUsdCents,
    priceInrPaise,
    neverAutoRenew: plan.neverAutoRenew,
    loopLimit,
    roleProfilesLimit: plan.roleProfilesLimit,
    downloadsLimit: plan.downloadsLimit,
    autopilotTrialDays: plan.autopilotTrialDays,
    tailoredCvsPerMonth: plan.tailoredCvsPerMonth,
    durationDays: plan.durationDays,
  };
}

export const SCENARIO_C_CATALOG: readonly PlanCatalogEntry[] = [
  makeEntry('free', 'aim_free', null, 1),
  makeEntry('starter_monthly_12', 'starter_monthly', 39_900, 2),
  makeEntry('sprint_30d_39', 'sprint_30d', 129_900, 5),
  makeEntry('sprint_90d_79', 'pass_90d', 249_900, 5),
  makeEntry('pro_monthly_29', 'pro_monthly', 99_900, 5),
];

/** Resolves either a canonical PlanId or a Scenario C marketing SKU alias. */
export function resolvePlanId(skuOrPlanId: string): PlanId | null {
  const normalized = skuOrPlanId.trim();
  if (isPlanId(normalized)) return normalized;
  return SKU_ALIASES[normalized] ?? null;
}

/** Finds the Scenario C catalog entry for a canonical PlanId or marketing SKU. */
export function getCatalogEntry(skuOrPlanId: string): PlanCatalogEntry | null {
  const planId = resolvePlanId(skuOrPlanId);
  if (!planId) return null;
  return SCENARIO_C_CATALOG.find((entry) => entry.planId === planId) ?? null;
}

/** Returns purchasable upgrade options for structured 402 quota payloads. */
export function listUpgradeOptions(): UpgradeOptionView[] {
  return SCENARIO_C_CATALOG.filter((e) => e.planId !== 'aim_free').map((e) => ({
    sku: e.sku,
    planId: e.planId,
    label: e.label,
    priceUsdCents: e.priceUsdCents,
    priceInrPaise: e.priceInrPaise,
    neverAutoRenew: e.neverAutoRenew,
    downloadsLimit: e.downloadsLimit,
    roleProfilesLimit: e.roleProfilesLimit,
    activeLoopsLimit: e.loopLimit,
  }));
}
