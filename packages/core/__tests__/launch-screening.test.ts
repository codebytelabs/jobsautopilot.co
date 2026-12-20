import { describe, expect, it } from 'vitest';
import {
  buildCanonicalCvDocument, buildScreeningAnswers, draftCoverAndRecruiterNote,
  hasStaleScreeningDrafts, isLegacyOrStaleScreeningDraft, resolveScreeningScope,
  restitchCvForJob, restitchCvForJobV2,
} from '../src/tailoring';
import {
  AnswerVaultSchema, DEFAULT_ANSWER_VAULT, upgradeBaseCvToV2,
  type AnswerVault, type BaseCvProfile, type PortalJob, type ProfileLoop,
} from '../src/types';

function makeCv(overrides: Partial<BaseCvProfile> = {}): BaseCvProfile {
  return {
    fullName: 'Maya Chen',
    headline: 'Senior Backend Engineer',
    location: 'Singapore',
    email: 'maya@example.com',
    summary: 'Backend engineer with 7 years building AWS, Terraform, and PostgreSQL services in Singapore.',
    skills: ['AWS', 'Terraform', 'PostgreSQL', 'Python', 'Docker'],
    education: 'B.Sc. Computer Science — NUS',
    languages: ['English'],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Senior Backend Engineer',
        company: 'Harbor Systems',
        period: '2021 – Present',
        location: 'Singapore',
        bullets: [
          'Assisted with PostgreSQL schema migrations reducing downtime by 40%.',
          'Built Python and AWS deployment scripts cutting provisioning time by 50%.',
        ],
      },
    ],
    sourceFileName: 'maya_chen.pdf',
    updatedAt: '2026-12-20T00:00:00Z',
    ...overrides,
  };
}

function makeLoop(overrides: Partial<ProfileLoop> = {}): ProfileLoop {
  return {
    id: 'loop-backend',
    name: 'Senior Backend',
    roleTitles: ['Senior Backend Engineer'],
    targetCountries: ['SG', 'US'],
    workModes: ['hybrid', 'remote', 'onsite'],
    minSalaryUsd: 160000,
    currency: 'SGD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 90,
    dailyLimit: 5,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['AWS', 'PostgreSQL'],
    accentAngle: 'High-throughput Kafka pipelines with sub-10ms p99 Redis caching in Rust',
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    ...overrides,
  };
}

function makeJob(overrides: Record<string, unknown> = {}): PortalJob {
  return {
    id: 'job-1',
    title: 'Senior Backend Engineer',
    company: 'Northstar Cloud',
    location: 'Singapore',
    countryCode: 'SG',
    workMode: 'hybrid',
    salaryLabel: 'SGD 150k–190k',
    salaryMinUsd: 150000,
    atsProvider: 'Ashby',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '1d ago',
    matchedLoopId: 'loop-backend',
    matchScore: 82,
    matchReasons: ['Stack match'],
    requiredSkills: ['AWS', 'PostgreSQL', 'Kafka', 'Redis', 'Rust'],
    descriptionSummary: 'Operate resilient cloud APIs with Kafka, Redis, and Rust at p99 latency targets.',
    sourceUrl: 'https://jobs.ashbyhq.com/northstar/1',
    status: 'discovered',
    ...overrides,
  } as PortalJob;
}

const DUAL_COUNTRY_VAULT: AnswerVault = {
  ...DEFAULT_ANSWER_VAULT,
  workAuthorizationSummary: 'Legacy free text — must be ignored',
  requireSponsorshipDefault: true,
  workAuthByCountry: {
    SG: { authorizedNow: true, needsSponsorship: false, attestedAt: '2026-12-01T00:00:00Z' },
    US: { authorizedNow: false, needsSponsorship: true, attestedAt: '2026-12-02T00:00:00Z' },
  },
};

function findByKind(items: ReturnType<typeof buildScreeningAnswers>, kind: string) {
  return items.find((q) => q.id.startsWith(`${kind}::`));
}

describe('LR-03 AnswerVault.workAuthByCountry schema', () => {
  it('validates canonical ISO2 keys and rejects invalid country codes', () => {
    expect(AnswerVaultSchema.safeParse(DUAL_COUNTRY_VAULT).success).toBe(true);
    expect(
      AnswerVaultSchema.safeParse({
        ...DEFAULT_ANSWER_VAULT,
        workAuthByCountry: { sg: { authorizedNow: true, needsSponsorship: false, attestedAt: '2026-12-01T00:00:00Z' } },
      }).success,
    ).toBe(false);
    expect(
      AnswerVaultSchema.safeParse({
        ...DEFAULT_ANSWER_VAULT,
        workAuthByCountry: { USA: { authorizedNow: true, needsSponsorship: false, attestedAt: '2026-12-01T00:00:00Z' } },
      }).success,
    ).toBe(false);
  });
});

describe('LR-03 buildScreeningAnswers country-scoped rules', () => {
  it('uses SG and US attestations independently and stays human-review-only', () => {
    const cv = makeCv();
    const loop = makeLoop();
    const sgJob = makeJob({ id: 'job-sg', countryCode: 'SG', location: 'Singapore', workMode: 'hybrid' });
    const usJob = makeJob({ id: 'job-us', countryCode: 'US', location: 'Seattle, WA', workMode: 'onsite' });

    const sgVisa = findByKind(buildScreeningAnswers({ baseCv: cv, loop, job: sgJob, vault: DUAL_COUNTRY_VAULT }), 'qa-visa');
    expect(sgVisa?.id).toBe('qa-visa::job-sg::hybrid:SG');
    expect(sgVisa?.answer).toContain('authorized to work in SG');
    expect(sgVisa?.answer).toContain('does not require sponsorship in SG');
    expect(sgVisa?.answer).not.toContain('US');
    expect(sgVisa?.needsHumanInput).toBe(true);

    const usVisa = findByKind(buildScreeningAnswers({ baseCv: cv, loop, job: usJob, vault: DUAL_COUNTRY_VAULT }), 'qa-visa');
    expect(usVisa?.id).toBe('qa-visa::job-us::onsite:US');
    expect(usVisa?.answer).toContain('not currently authorized to work in US');
    expect(usVisa?.answer).toContain('requires sponsorship in US');
    expect(usVisa?.answer).not.toContain('SG');
    expect(usVisa?.needsHumanInput).toBe(true);
  });

  it('requires explicit selection for remote, unknown, and multi-country roles with no yes/no payload', () => {
    const cv = makeCv();
    const loop = makeLoop();
    const remoteJob = makeJob({ id: 'job-remote', countryCode: 'Remote', location: 'Remote', workMode: 'remote' });
    const unselected = findByKind(buildScreeningAnswers({ baseCv: cv, loop, job: remoteJob, vault: DUAL_COUNTRY_VAULT }), 'qa-visa');
    expect(unselected?.answer).toContain('Needs your answer');
    expect(unselected?.answer).not.toMatch(/\b(yes|no)\b/i);
    expect(unselected?.needsHumanInput).toBe(true);

    const selectedRemote = findByKind(
      buildScreeningAnswers({ baseCv: cv, loop, job: remoteJob, vault: DUAL_COUNTRY_VAULT, selectedCountryCode: 'SG' }),
      'qa-visa',
    );
    expect(selectedRemote?.id).toBe('qa-visa::job-remote::remote:selected:SG');
    expect(selectedRemote?.answer).toContain('authorized to work in SG');
    expect(selectedRemote?.needsHumanInput).toBe(true);

    const restrictedRemote = makeJob({
      id: 'job-rem-us',
      workMode: 'remote',
      countryCode: 'US',
      posting: { workMode: 'remote', countryCodes: ['US', 'CA'], remoteEligibility: { kind: 'restricted', countryCodes: ['US', 'CA'] } },
    });
    const mismatch = findByKind(
      buildScreeningAnswers({ baseCv: cv, loop, job: restrictedRemote, vault: DUAL_COUNTRY_VAULT, selectedCountryCode: 'SG' }),
      'qa-visa',
    );
    expect(mismatch?.answer).toContain('Needs your answer');
    expect(mismatch?.answer).not.toMatch(/\b(yes|no)\b/i);
    expect(mismatch?.needsHumanInput).toBe(true);

    const multiJob = makeJob({
      id: 'job-multi',
      workMode: 'onsite',
      countryCode: 'SG',
      posting: { workMode: 'onsite', countryCodes: ['SG', 'US'] },
    });
    const multiUnselected = findByKind(buildScreeningAnswers({ baseCv: cv, loop, job: multiJob, vault: DUAL_COUNTRY_VAULT }), 'qa-visa');
    expect(multiUnselected?.answer).toContain('Needs your answer');
    expect(multiUnselected?.answer).not.toMatch(/\b(yes|no)\b/i);

    const multiUs = findByKind(
      buildScreeningAnswers({ baseCv: cv, loop, job: multiJob, vault: DUAL_COUNTRY_VAULT, selectedCountryCode: 'US' }),
      'qa-visa',
    );
    expect(multiUs?.answer).toContain('requires sponsorship in US');
    expect(multiUs?.needsHumanInput).toBe(true);
  });

  it('ignores legacy sponsorship toggle, free-text summary, and v2 workAuthorization', () => {
    const cv = makeCv();
    const v2 = upgradeBaseCvToV2(cv);
    v2.identity.workAuthorization = 'Singapore Citizen';
    const cvWithV2 = { ...cv, v2 };
    const job = makeJob({ id: 'job-sg', countryCode: 'SG', workMode: 'hybrid' });

    for (const toggle of [true, false]) {
      const loop = makeLoop({ visaSponsorshipNeeded: toggle });
      const vault: AnswerVault = { ...DEFAULT_ANSWER_VAULT, requireSponsorshipDefault: toggle, workAuthorizationSummary: 'Authorized everywhere' };
      const packet = restitchCvForJob(cvWithV2, loop, job, { vault });
      const visa = findByKind(packet.screeningQa, 'qa-visa');
      expect(visa?.answer).toContain('Needs your answer');
      expect(visa?.answer).not.toMatch(/\b(yes|no)\b/i);
      expect(visa?.needsHumanInput).toBe(true);
    }
  });

  it('treats null fields and invalid timestamps as Needs your answer and surfaces contradictory job sponsorship', () => {
    const cv = makeCv();
    const loop = makeLoop();
    const job = makeJob({
      id: 'job-us-nospon',
      countryCode: 'US',
      workMode: 'onsite',
      posting: { workMode: 'onsite', countryCodes: ['US'], sponsorship: 'not_offered' },
    });

    const nullVault: AnswerVault = {
      ...DEFAULT_ANSWER_VAULT,
      workAuthByCountry: { US: { authorizedNow: null, needsSponsorship: true, attestedAt: '2026-12-01T00:00:00Z' } },
    };
    const nullVisa = findByKind(buildScreeningAnswers({ baseCv: cv, loop, job, vault: nullVault }), 'qa-visa');
    expect(nullVisa?.answer).toContain('Needs your answer');
    expect(nullVisa?.answer).not.toMatch(/\b(yes|no)\b/i);
    expect(nullVisa?.needsHumanInput).toBe(true);

    const badDateVault: AnswerVault = {
      ...DEFAULT_ANSWER_VAULT,
      workAuthByCountry: { US: { authorizedNow: false, needsSponsorship: true, attestedAt: 'not-a-date' } },
    };
    const badDateVisa = findByKind(buildScreeningAnswers({ baseCv: cv, loop, job, vault: badDateVault }), 'qa-visa');
    expect(badDateVisa?.answer).toContain('Needs your answer');

    const contradiction = findByKind(buildScreeningAnswers({ baseCv: cv, loop, job, vault: DUAL_COUNTRY_VAULT }), 'qa-visa');
    expect(contradiction?.answer).toContain('requires sponsorship in US');
    expect(contradiction?.answer).toContain('sponsorship is not offered');
    expect(contradiction?.needsHumanInput).toBe(true);
  });

  it('handles compensation unset, currency/period mismatch, unknown job pay, and notice period honestly', () => {
    const cv = makeCv();
    const job = makeJob({
      id: 'job-comp',
      posting: { workMode: 'hybrid', countryCodes: ['SG'], salary: { min: 120000, max: 160000, currency: 'USD', period: 'year', source: 'employer' } },
    });

    const unset = buildScreeningAnswers({ baseCv: cv, loop: makeLoop({ minSalaryUsd: 0 }), job, vault: DEFAULT_ANSWER_VAULT });
    expect(findByKind(unset, 'qa-salary')?.answer).toContain('Needs your answer');
    expect(findByKind(unset, 'qa-salary')?.needsHumanInput).toBe(true);
    expect(findByKind(unset, 'qa-notice')?.answer).toContain('Needs your answer');
    expect(findByKind(unset, 'qa-notice')?.answer).not.toContain('30 days');

    const mismatch = buildScreeningAnswers({
      baseCv: cv,
      loop: makeLoop({ currency: 'SGD', minSalaryUsd: 180000 }),
      job,
      vault: { ...DEFAULT_ANSWER_VAULT, compensationPeriod: 'year', noticePeriodLabel: '2 months' },
    });
    const salary = findByKind(mismatch, 'qa-salary');
    expect(salary?.answer).toContain('SGD 180,000/year');
    expect(salary?.answer).not.toContain('aligned with range');
    expect(salary?.answer).toContain('USD/year');
    expect(salary?.needsHumanInput).toBe(true);
    expect(findByKind(mismatch, 'qa-notice')?.answer).toBe('2 months');
    expect(findByKind(mismatch, 'qa-notice')?.needsHumanInput).toBe(false);
  });

  it('detects legacy and cross-job/cross-scope stale screening drafts', () => {
    const job = makeJob({ id: 'job-sg', countryCode: 'SG', workMode: 'hybrid' });
    const scope = resolveScreeningScope(job);
    const fresh = buildScreeningAnswers({ baseCv: makeCv(), loop: makeLoop(), job, vault: DUAL_COUNTRY_VAULT });
    expect(hasStaleScreeningDrafts(fresh, 'job-sg', scope)).toBe(false);
    expect(isLegacyOrStaleScreeningDraft({ id: 'qa-visa', question: 'Q', answer: 'Yes', needsHumanInput: false }, 'job-sg', scope)).toBe(true);
    expect(hasStaleScreeningDrafts(fresh, 'job-other', scope)).toBe(true);
    expect(hasStaleScreeningDrafts(fresh, 'job-sg', 'remote:selected:US')).toBe(true);
  });

  it('shares the exact same screening path across V1 and V2 restitchers', () => {
    const cv = makeCv();
    const v2 = upgradeBaseCvToV2(cv);
    const loop = makeLoop();
    const job = makeJob({ id: 'job-parity', countryCode: 'SG', workMode: 'hybrid' });
    const v1Packet = restitchCvForJob(cv, loop, job, { vault: DUAL_COUNTRY_VAULT });
    const v2Overlay = restitchCvForJobV2(v2, job, { loop, vault: DUAL_COUNTRY_VAULT });
    expect(findByKind([...v1Packet.screeningQa], 'qa-visa')).toEqual(findByKind([...v2Overlay.screeningQa], 'qa-visa'));
    expect(findByKind([...v1Packet.screeningQa], 'qa-notice')).toEqual(findByKind([...v2Overlay.screeningQa], 'qa-notice'));
  });
});

describe('LR-03 neutral outreach, verb honesty, and zero fabrication', () => {
  it('uses neutral Seattle closing, preserves assisted verb honesty, and invents zero Kafka/p99/Redis/Rust', () => {
    const cv = makeCv();
    const loop = makeLoop();
    const seattleJob = makeJob({ id: 'job-sea', location: 'Seattle, WA', countryCode: 'US', workMode: 'onsite' });
    const packet = restitchCvForJob(cv, loop, seattleJob, { vault: DEFAULT_ANSWER_VAULT });
    const doc = buildCanonicalCvDocument({ baseCv: cv, packet, archetype: 'americas_letter', vault: DEFAULT_ANSWER_VAULT });
    const draft = draftCoverAndRecruiterNote(cv, loop, seattleJob, packet);

    expect(draft.coverLetterBody).toContain('I’d welcome the chance to discuss the role and share more about this work.');
    expect(draft.coverLetterBody).not.toContain('I delivered');
    expect(draft.coverLetterBody).toContain('Assisted with PostgreSQL schema migrations');
    expect(draft.coverLetterBody).not.toMatch(/Seattle|relocat|ready to step in|onsite work in|right to work|citizen/i);

    const combined = [
      packet.tailoredHeadline,
      packet.tailoredSummary,
      JSON.stringify(packet.screeningQa),
      JSON.stringify(doc),
      draft.coverLetterBody,
      draft.recruiterColdNote,
    ].join('\n');
    for (const banned of ['Kafka', 'p99', 'Redis', 'Rust']) {
      expect(combined).not.toContain(banned);
    }
  });
});
