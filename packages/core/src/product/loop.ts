export type PlanTier = 'free' | 'sprint' | 'pro';
export type ApplicationStatus = 'draft' | 'approved' | 'submitted' | 'replied' | 'closed';
export type ApplicationEvent = 'approve' | 'submit' | 'reply' | 'close';

export function tailorQuota(plan: PlanTier): number {
  if (plan === 'free') return 3;
  return 75;
}

export function canTailor(used: number, plan: PlanTier): boolean {
  return used < tailorQuota(plan);
}

export function cohortAverage(values: readonly number[]): number | null {
  if (values.length < 5) return null;
  const total = values.reduce((sum, value) => sum + value, 0);
  return total / values.length;
}

export function nextApplicationStatus(
  current: ApplicationStatus,
  event: ApplicationEvent,
): ApplicationStatus {
  if (event === 'approve' && current === 'draft') return 'approved';
  if (event === 'submit' && current === 'approved') return 'submitted';
  if (event === 'reply' && current === 'submitted') return 'replied';
  if (event === 'close') return 'closed';
  return current;
}

export function visaGuidance(country: string, sanctioned: boolean): string {
  if (country === 'SG') return 'COMPASS guidance only. No fabricated sponsor register.';
  if (sanctioned) return 'Sanctioned employer';
  return 'Check the official register';
}

export function auditScore(checks: readonly boolean[]): number {
  return checks.filter(Boolean).length;
}
