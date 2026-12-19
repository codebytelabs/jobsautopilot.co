import { describe, expect, it } from 'vitest';
import { evaluateEligibilityGate } from '../src/scoring/eligibility-gate';
import { scoreJobAgainstLoop } from '../src/scoring/loop-matcher';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '../src/types/autopilot';

function makeBaseCv(): BaseCvProfile {
  return {
    fullName: 'Sam Patel',
    headline: 'Senior Software Engineer',
    location: 'London, UK',
    summary: 'Distributed systems engineer.',
    skills: ['TypeScript', 'PostgreSQL', 'Go'],
    education: 'B.Sc. Computer Science',
    languages: ['English'],
    experiences: [],
    sourceFileName: 'cv.pdf',
    updatedAt: '2026-12-19',
  };
}

function makeLoop(overrides: Partial<ProfileLoop> = {}): ProfileLoop {
  return {
    id: 'loop-1',
    name: 'Senior Software Engineer',
    roleTitles: ['Senior Software Engineer'],
    targetCountries: ['US', 'UK'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 120000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'copilot',
    dreamThreshold: 90,
    dailyLimit: 10,
    visaSponsorshipNeeded: true,
    isActive: true,
    highlightedSkills: ['TypeScript'],
    accentAngle: 'Backend',
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    ...overrides,
  };
}

function makeJob(overrides: Partial<PortalJob> = {}): PortalJob {
  return {
    id: 'job-1',
    title: 'Senior Software Engineer',
    company: 'Acme Corp',
    location: 'New York, NY',
    countryCode: 'US',
    workMode: 'hybrid',
    salaryLabel: '$160k',
    salaryMinUsd: 160000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: false,
    verifiedActive: true,
    postedAgo: '1h ago',
    matchedLoopId: 'loop-1',
    matchScore: 0,
    matchReasons: [],
    requiredSkills: ['TypeScript', 'PostgreSQL'],
    descriptionSummary: 'Build scalable distributed services.',
    sourceUrl: 'https://boards.greenhouse.io/acme/1',
    status: 'discovered',
    ...overrides,
  };
}

describe('evaluateEligibilityGate', () => {
  it('flags citizenship hard stop with verbatim quoted clause', () => {
    const res = evaluateEligibilityGate({
      jobText: 'Build platform tooling. Candidates must be a US citizen to apply for this position. Competitive salary.',
      jobCountryCode: 'US',
      candidateNeedsSponsorship: true,
    });
    expect(res.status).toBe('fail');
    expect(res.label).toBe('Eligibility Hard Stop');
    expect(res.quotedClause).toBe('Candidates must be a US citizen to apply for this position.');
    expect(res.reason).toContain('Citizenship required');
  });

  it('flags security clearance and permanent residency hard stops', () => {
    const clearance = evaluateEligibilityGate({
      jobText: 'Active TS/SCI security clearance required on day one.',
      candidateNeedsSponsorship: true,
    });
    expect(clearance.status).toBe('fail');
    expect(clearance.quotedClause).toContain('TS/SCI');

    const pr = evaluateEligibilityGate({
      jobText: 'This role is open to permanent residents only.',
      candidateNeedsSponsorship: true,
    });
    expect(pr.status).toBe('fail');
    expect(pr.reason).toContain('Permanent residency');
  });

  it('flags explicit no-sponsorship clauses before pass patterns', () => {
    const res = evaluateEligibilityGate({
      jobText: 'We are unable to sponsor visas for this role at this time.',
      visaFriendlyFlag: true,
      candidateNeedsSponsorship: true,
    });
    expect(res.status).toBe('fail');
    expect(res.label).toBe('Eligibility Hard Stop');
    expect(res.quotedClause).toBe('We are unable to sponsor visas for this role at this time.');
  });

  it('clamps quotedClause to at most 180 characters', () => {
    const longClause = `We are unable to sponsor any work authorization ${'across all regional business units '.repeat(8)}today.`;
    const res = evaluateEligibilityGate({
      jobText: longClause,
      candidateNeedsSponsorship: true,
    });
    expect(res.status).toBe('fail');
    expect(res.quotedClause).not.toBeNull();
    expect(res.quotedClause!.length).toBeLessThanOrEqual(180);
  });

  it('passes verified visa sponsorship clauses and visaFriendlyFlag', () => {
    const textPass = evaluateEligibilityGate({
      jobText: 'We sponsor Skilled Worker visas and relocation for strong engineers.',
      candidateNeedsSponsorship: true,
    });
    expect(textPass.status).toBe('pass');
    expect(textPass.label).toBe('Visa Sponsorship Verified');
    expect(textPass.quotedClause).toContain('We sponsor Skilled Worker visas');

    const flagPass = evaluateEligibilityGate({
      jobText: 'Join our distributed systems engineering group.',
      visaFriendlyFlag: true,
      candidateNeedsSponsorship: true,
    });
    expect(flagPass.status).toBe('pass');
    expect(flagPass.quotedClause).toBeNull();
  });

  it('treats silence as unverified and warns on high-risk sectors', () => {
    const highRisk = evaluateEligibilityGate({
      jobText: 'Join our federal defense cloud engineering division.',
      candidateNeedsSponsorship: true,
    });
    expect(highRisk.status).toBe('unverified');
    expect(highRisk.highRiskSector).toBe(true);
    expect(highRisk.label).toBe('Unverified · High-Risk Sector');
    expect(highRisk.reason.toLowerCase()).toContain('silence is not permission');

    const standard = evaluateEligibilityGate({
      jobText: 'Join our consumer analytics engineering team.',
      candidateNeedsSponsorship: true,
    });
    expect(standard.status).toBe('unverified');
    expect(standard.highRiskSector).toBe(false);
    expect(standard.label).toBe('Sponsorship Unverified');
  });

  it('returns not_applicable for domestic authorized candidate', () => {
    const withCountry = evaluateEligibilityGate({
      jobText: 'Must be a US citizen.',
      jobCountryCode: 'US',
      candidateNeedsSponsorship: false,
      authorizedCountries: ['US', 'CA'],
    });
    expect(withCountry.status).toBe('not_applicable');
    expect(withCountry.label).toBe('Work-Auth Clear');

    const noCountry = evaluateEligibilityGate({
      jobText: 'Standard software role.',
      candidateNeedsSponsorship: false,
    });
    expect(noCountry.status).toBe('not_applicable');
  });

  it('attaches eligibility cleanly in scoreJobAgainstLoop without altering score', () => {
    const result = scoreJobAgainstLoop(
      makeBaseCv(),
      makeLoop({ visaSponsorshipNeeded: true }),
      makeJob({ descriptionSummary: 'We will not sponsor visas for this position.' }),
    );
    expect(result.score).toBeGreaterThan(0);
    expect(result.eligibility?.status).toBe('fail');
    expect(result.eligibility?.quotedClause).toBe('We will not sponsor visas for this position.');
  });
});
