import { describe, expect, it } from 'vitest';
import { canonicalKey, mergePostings, type CanonicalInput } from '../src/jobs/dedupe';

describe('canonical key', () => {
  it('is stable for accents and punctuation', async () => {
    const left = await canonicalKey(sample('Acme, Inc.', 'Staff Engineer'));
    const right = await canonicalKey(sample('acme inc', 'staff engineer'));
    expect(left).toBe(right);
    expect(left).toMatch(/^[0-9a-f]{64}$/);
  });

  it('keeps the company ATS apply url inside 14 days', async () => {
    const merged = await mergePostings([
      sample('Acme', 'Engineer', { source: 'user_import', applyUrl: 'https://agg.example/1', seenAtMs: 0 }),
      sample('Acme', 'Engineer', {
        source: 'company_ats',
        applyUrl: 'https://boards.example/acme/1',
        sourceId: 'ats-1',
        seenAtMs: 86_400_000,
      }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.applyUrl).toBe('https://boards.example/acme/1');
    expect(merged[0]?.sourceIds).toEqual(['user-1', 'ats-1']);
  });
});

function sample(
  company: string,
  title: string,
  overrides: Partial<CanonicalInput> = {},
): CanonicalInput {
  return {
    company,
    title,
    countryCode: 'US',
    cityOrRemote: 'Remote',
    source: 'company_ats',
    applyUrl: 'https://boards.example/job',
    sourceId: 'user-1',
    seenAtMs: 0,
    ...overrides,
  };
}
