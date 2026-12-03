import { describe, expect, it } from 'vitest';

import { coachRead, metrics, requirePlatformAdmin } from '../../src/app/api/v1/orgs/metrics';

describe('org aggregate metrics', () => {
  it('returns null cells when member count is below five', () => {
    const cells = metrics(4, {
      total_applications_submitted: 12,
      total_interviews: 3,
      total_offers: 1,
      interview_conversion_pct: 25,
    });
    expect(cells.total_applications_submitted).toBeNull();
    expect(cells.total_interviews).toBeNull();
    expect(cells.total_offers).toBeNull();
    expect(cells.interview_conversion_pct).toBeNull();
  });

  it('passes through cells when count is at least five', () => {
    const input = {
      total_applications_submitted: 40,
      total_interviews: 10,
      total_offers: 2,
      interview_conversion_pct: 25,
    };
    expect(metrics(5, input)).toEqual(input);
  });
});

describe('coach read gate', () => {
  const now = new Date('2026-06-01T12:00:00.000Z');

  it('rejects missing or revoked grants', () => {
    expect(coachRead(null, now).allowed).toBe(false);
    expect(
      coachRead({ expiresAt: '2026-12-01T00:00:00.000Z', revokedAt: '2026-06-01T00:00:00.000Z' }, now).allowed,
    ).toBe(false);
  });

  it('rejects expired grants', () => {
    const result = coachRead({ expiresAt: '2026-05-01T00:00:00.000Z' }, now);
    expect(result.allowed).toBe(false);
    if (!result.allowed) expect(result.status).toBe(403);
  });

  it('allows active unrevoked grants', () => {
    expect(coachRead({ expiresAt: '2026-12-01T00:00:00.000Z' }, now).allowed).toBe(true);
  });
});

describe('platform admin role gate', () => {
  it('accepts only platform_admin', () => {
    expect(requirePlatformAdmin('platform_admin')).toBe(true);
    expect(requirePlatformAdmin('org_admin')).toBe(false);
    expect(requirePlatformAdmin(undefined)).toBe(false);
  });
});