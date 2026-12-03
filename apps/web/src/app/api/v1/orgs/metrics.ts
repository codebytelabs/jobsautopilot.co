export type MetricCells = Record<string, number>;

export type SuppressedCells = Record<string, null>;

export function metrics(count: number, cells: MetricCells): MetricCells | SuppressedCells {
  if (count < 5) {
    return Object.fromEntries(Object.keys(cells).map((key) => [key, null])) as SuppressedCells;
  }
  return cells;
}

export type CoachGrant = {
  expiresAt: string;
  revokedAt?: string | null;
};

export type CoachReadResult =
  | { allowed: true }
  | { allowed: false; status: 403; code: 'COACH_GRANT_REQUIRED' };

export function coachRead(grant: CoachGrant | null | undefined, now: Date): CoachReadResult {
  if (!grant || grant.revokedAt) {
    return { allowed: false, status: 403, code: 'COACH_GRANT_REQUIRED' };
  }
  const expires = new Date(grant.expiresAt);
  if (Number.isNaN(expires.getTime()) || expires <= now) {
    return { allowed: false, status: 403, code: 'COACH_GRANT_REQUIRED' };
  }
  return { allowed: true };
}

export function requirePlatformAdmin(role: string | undefined): boolean {
  return role === 'platform_admin';
}