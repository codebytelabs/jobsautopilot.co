import { describe, expect, it } from 'vitest';
import { hardFilter } from '../src/scoring/filters';
import { scoreJobAgainstLoop } from '../src/scoring/loop-matcher';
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
  it('caps non-engineering roles below engineering loop thresholds', () => {
    const result = scoreJobAgainstLoop(
      {
        fullName: 'Alex Rivera', headline: 'Senior Backend Engineer', location: 'New York, NY',
        summary: 'Backend systems engineer', skills: ['Go', 'PostgreSQL', 'Kafka'],
        education: 'B.S. CS', languages: ['English'], experiences: [], sourceFileName: 'cv.pdf', updatedAt: '2026-12-08',
      },
      {
        id: 'loop-backend', name: 'Senior Backend Engineer', roleTitles: ['Senior Backend Engineer'],
        targetCountries: ['US'], workModes: ['hybrid'], minSalaryUsd: 150000, currency: 'USD',
        stretchMode: 'smart_restitch', autopilotMode: 'copilot', dreamThreshold: 92, dailyLimit: 10,
        visaSponsorshipNeeded: false, isActive: true, highlightedSkills: ['Go'], accentAngle: 'Backend',
        stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
      },
      {
        id: 'live-ramp-partner', title: 'Senior Channel Partner Manager, Global Advisory',
        company: 'Ramp', location: 'New York, NY (HQ)', countryCode: 'US', workMode: 'hybrid',
        salaryLabel: 'Not listed', salaryMinUsd: 0, atsProvider: 'Ashby',
        directAutoApplySupported: false, hasCaptchaOrLoginWall: false, visaFriendly: true,
        verifiedActive: true, postedAgo: '2m ago', matchedLoopId: 'loop-backend', matchScore: 0,
        matchReasons: [], requiredSkills: ['Go'], descriptionSummary: 'Lead go-to-market channel partnerships.',
        sourceUrl: 'https://jobs.ashbyhq.com/ramp/123', status: 'discovered',
      },
    );
    expect(result.score).toBeLessThanOrEqual(48);

    const bizDev = scoreJobAgainstLoop(
      {
        fullName: 'Alex Rivera', headline: 'Senior Backend Engineer', location: 'New York, NY',
        summary: 'Backend systems engineer', skills: ['Go', 'PostgreSQL', 'Kafka'],
        education: 'B.S. CS', languages: ['English'], experiences: [], sourceFileName: 'cv.pdf', updatedAt: '2026-12-08',
      },
      {
        id: 'loop-backend', name: 'Founding Full-Stack Engineer', roleTitles: ['Founding Full-Stack Engineer'],
        targetCountries: ['US'], workModes: ['hybrid'], minSalaryUsd: 150000, currency: 'USD',
        stretchMode: 'smart_restitch', autopilotMode: 'copilot', dreamThreshold: 92, dailyLimit: 10,
        visaSponsorshipNeeded: false, isActive: true, highlightedSkills: ['Go'], accentAngle: 'Full-Stack',
        stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
      },
      {
        id: 'live-notion-bizdev', title: 'Business Development Manager, Product & Platform',
        company: 'Notion', location: 'San Francisco, CA', countryCode: 'US', workMode: 'hybrid',
        salaryLabel: 'Not listed', salaryMinUsd: 0, atsProvider: 'Ashby',
        directAutoApplySupported: false, hasCaptchaOrLoginWall: false, visaFriendly: true,
        verifiedActive: true, postedAgo: '5m ago', matchedLoopId: 'loop-backend', matchScore: 0,
        matchReasons: [], requiredSkills: ['Platform'], descriptionSummary: 'Grow Notion ecosystem platform partnerships.',
        sourceUrl: 'https://jobs.ashbyhq.com/notion/bizdev', status: 'discovered',
      },
    );
    expect(bizDev.score).toBeLessThanOrEqual(48);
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
