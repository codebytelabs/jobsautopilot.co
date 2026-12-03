import { describe, expect, it } from 'vitest';
import { hardFilter } from '../src/scoring/filters';
import { scoreJob, type RubricInput } from '../src/scoring/rubric';

describe('match rubric', () => {
  it('returns the same card on two runs', () => {
    const first = scoreJob(sample());
    const second = scoreJob(sample());
    expect(second).toEqual(first);
    expect(first.grade).toBe('B');
    expect(first.total).toBe(84);
  });

  it('gives extracted facts zero skill weight', () => {
    const card = scoreJob(sample({
      facts: [{ status: 'extracted', skills: ['python', 'sql'], quantified: true }],
    }));
    expect(card.components.skills).toBe(0);
    expect(card.components.evidence).toBe(0);
  });

  it('records why a job was skipped', () => {
    const decision = hardFilter(
      {
        id: 'job-1',
        isActive: true,
        ageDays: 3,
        countryCode: 'US',
        company: 'Acme',
        workMode: 'remote',
        salaryMonthly: 1000,
        sponsorConfidence: 'verified_sponsor',
      },
      {
        targetCountries: ['SG'],
        avoidCompanies: [],
        workModes: ['remote'],
        salaryFloorMonthly: null,
        requiresSponsorship: false,
      },
    );
    expect(decision.passed).toBe(false);
    expect(decision.reasons).toContain('Country is outside targets');
  });
});

function sample(overrides: Partial<RubricInput> = {}): RubricInput {
  return {
    mustHaveSkills: ['python', 'sql'],
    facts: [{ status: 'confirmed', skills: ['python'], quantified: true }],
    seniorityStepsApart: 0,
    requiresSponsorship: false,
    sponsorConfidence: 'verified_sponsor',
    domainOverlap: 1,
    careerSwitch: false,
    workModeFit: true,
    salaryDisclosed: true,
    salaryAligned: true,
    stackOverlap: 1,
    ageDays: 1,
    languageOk: true,
    ghostPenalty: 0,
    ...overrides,
  };
}
