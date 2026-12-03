export interface FilterJob {
  id: string;
  isActive: boolean;
  ageDays: number;
  countryCode: string;
  company: string;
  workMode: 'remote' | 'hybrid' | 'onsite' | 'unknown';
  salaryMonthly: number | null;
  sponsorConfidence: string;
}

export interface FilterPrefs {
  targetCountries: readonly string[];
  avoidCompanies: readonly string[];
  workModes: readonly string[];
  salaryFloorMonthly: number | null;
  requiresSponsorship: boolean;
}

export interface FilterDecision {
  passed: boolean;
  reasons: string[];
}

const BLOCKED = new Set(['explicitly_excluded', 'sanctioned_employer']);

export function hardFilter(job: FilterJob, prefs: FilterPrefs): FilterDecision {
  const reasons = collectReasons(job, prefs);
  return { passed: reasons.length === 0, reasons };
}

function collectReasons(job: FilterJob, prefs: FilterPrefs): string[] {
  const reasons: string[] = [];
  pushInactive(reasons, job);
  pushCountry(reasons, job, prefs);
  pushCompany(reasons, job, prefs);
  pushMode(reasons, job, prefs);
  pushSalary(reasons, job, prefs);
  pushSponsor(reasons, job, prefs);
  return reasons;
}

function pushInactive(reasons: string[], job: FilterJob): void {
  if (!job.isActive) reasons.push('Job is not active');
  if (job.ageDays > 30) reasons.push('Older than 30 days');
}

function pushCountry(reasons: string[], job: FilterJob, prefs: FilterPrefs): void {
  if (!prefs.targetCountries.includes(job.countryCode)) reasons.push('Country is outside targets');
}

function pushCompany(reasons: string[], job: FilterJob, prefs: FilterPrefs): void {
  const blocked = prefs.avoidCompanies.some((name) => name.toLowerCase() === job.company.toLowerCase());
  if (blocked) reasons.push('Company is on the avoid list');
}

function pushMode(reasons: string[], job: FilterJob, prefs: FilterPrefs): void {
  if (prefs.workModes.length === 0) return;
  if (!prefs.workModes.includes(job.workMode)) reasons.push('Work mode does not match');
}

function pushSalary(reasons: string[], job: FilterJob, prefs: FilterPrefs): void {
  const floor = prefs.salaryFloorMonthly;
  if (floor === null || job.salaryMonthly === null) return;
  if (job.salaryMonthly < floor * 0.85) reasons.push('Disclosed salary is more than 15% under the floor');
}

function pushSponsor(reasons: string[], job: FilterJob, prefs: FilterPrefs): void {
  if (prefs.requiresSponsorship && BLOCKED.has(job.sponsorConfidence)) {
    reasons.push('Sponsorship is excluded or sanctioned');
  }
}
