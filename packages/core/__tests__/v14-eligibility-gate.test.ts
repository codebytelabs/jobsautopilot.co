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

  it('uses workAuthByCountry as single source of truth over loop.visaSponsorshipNeeded and loop.targetCountries', () => {
    const sgNeedsSponsor = {
      SG: { authorizedNow: true, needsSponsorship: true, attestedAt: '2026-12-20T00:00:00.000Z' },
    };
    const sgUnauthNeedsSponsor = {
      SG: { authorizedNow: false, needsSponsorship: true, attestedAt: '2026-12-20T00:00:00.000Z' },
    };
    const neutral = evaluateEligibilityGate({
      jobText: 'Join our Singapore infrastructure team.',
      jobCountryCode: 'SG',
      evidencedCountryCodes: ['SG'],
      jobWorkMode: 'onsite',
      candidateNeedsSponsorship: false,
      authorizedCountries: ['SG'],
      workAuthByCountry: sgNeedsSponsor,
    });
    expect(neutral.status).toBe('unverified');
    expect(neutral.label).toBe('Sponsorship Unverified');
    expect(neutral.reason).toContain('SG attestation');

    const sponsored = evaluateEligibilityGate({
      jobText: 'We sponsor work visas for Singapore roles.',
      jobCountryCode: 'SG',
      evidencedCountryCodes: ['SG'],
      jobWorkMode: 'onsite',
      candidateNeedsSponsorship: false,
      authorizedCountries: ['SG'],
      workAuthByCountry: sgUnauthNeedsSponsor,
    });
    expect(sponsored.status).toBe('pass');
    expect(sponsored.label).toBe('Visa Sponsorship Verified');
    expect(sponsored.reason).toContain('SG attestation');

    const blocked = evaluateEligibilityGate({
      jobText: 'Unable to sponsor visas for this role.',
      jobCountryCode: 'SG',
      evidencedCountryCodes: ['SG'],
      jobWorkMode: 'onsite',
      candidateNeedsSponsorship: false,
      authorizedCountries: ['SG'],
      workAuthByCountry: sgNeedsSponsor,
    });
    expect(blocked.status).toBe('fail');
    expect(blocked.label).toBe('Eligibility Hard Stop');
    expect(blocked.reason).toContain('SG attestation');

    const loopResult = scoreJobAgainstLoop(
      makeBaseCv(),
      makeLoop({ targetCountries: ['SG'], visaSponsorshipNeeded: false }),
      makeJob({ countryCode: 'SG', workMode: 'onsite', descriptionSummary: 'Run distributed services in Singapore.' }),
      {
        workAuthorizationSummary: '',
        requireSponsorshipDefault: false,
        noticePeriodLabel: '',
        compensationExpectation: '',
        workAuthByCountry: sgNeedsSponsor,
        linkedinUrl: '',
        githubUrl: '',
        portfolioUrl: '',
        cefrLanguagesSummary: '',
        optionalNationality: '',
        showPhotoPlaceholder: false,
        customAnswers: {},
      },
    );
    expect(loopResult.eligibility?.label).not.toBe('Work-Auth Clear');
    expect(loopResult.eligibility?.status).toBe('unverified');
  });

  it('never returns Work-Auth Clear when attestation is missing, remote, or multi-country', () => {
    const missing = evaluateEligibilityGate({
      jobText: 'Join our Singapore team.',
      jobCountryCode: 'SG',
      evidencedCountryCodes: ['SG'],
      jobWorkMode: 'onsite',
      candidateNeedsSponsorship: false,
      authorizedCountries: ['SG'],
      workAuthByCountry: {},
    });
    expect(missing.status).toBe('unverified');
    expect(missing.label).toBe('Work-Auth Unconfirmed');
    expect(missing.reason).toContain('SG');

    const hardStopMissing = evaluateEligibilityGate({
      jobText: 'Must be a Singapore citizen.',
      jobCountryCode: 'SG',
      evidencedCountryCodes: ['SG'],
      jobWorkMode: 'onsite',
      candidateNeedsSponsorship: false,
      authorizedCountries: ['SG'],
      workAuthByCountry: {},
    });
    expect(hardStopMissing.status).toBe('fail');
    expect(hardStopMissing.label).toBe('Eligibility Hard Stop');

    const clearAtt = {
      SG: { authorizedNow: true, needsSponsorship: false, attestedAt: '2026-12-20T00:00:00.000Z' },
    };
    const remote = evaluateEligibilityGate({
      jobText: 'Remote engineering role.',
      jobCountryCode: 'SG',
      evidencedCountryCodes: ['SG'],
      jobWorkMode: 'remote',
      candidateNeedsSponsorship: false,
      authorizedCountries: ['SG'],
      workAuthByCountry: clearAtt,
    });
    expect(remote.status).toBe('unverified');
    expect(remote.label).toBe('Work-Auth Unconfirmed');

    const multi = evaluateEligibilityGate({
      jobText: 'Singapore or Australia role.',
      jobCountryCode: 'SG',
      evidencedCountryCodes: ['SG', 'AU'],
      jobWorkMode: 'onsite',
      candidateNeedsSponsorship: false,
      authorizedCountries: ['SG'],
      workAuthByCountry: clearAtt,
    });
    expect(multi.status).toBe('unverified');
    expect(multi.label).toBe('Work-Auth Unconfirmed');

    const clear = evaluateEligibilityGate({
      jobText: 'Join our Singapore team.',
      jobCountryCode: 'SG',
      evidencedCountryCodes: ['SG'],
      jobWorkMode: 'onsite',
      candidateNeedsSponsorship: false,
      authorizedCountries: [],
      workAuthByCountry: clearAtt,
    });
    expect(clear.status).toBe('not_applicable');
    expect(clear.label).toBe('Work-Auth Clear');
    expect(clear.reason).toContain('SG Answer Vault attestation');
  });
});
