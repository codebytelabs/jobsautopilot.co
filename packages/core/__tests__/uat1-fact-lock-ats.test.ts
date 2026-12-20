import { describe, expect, it } from 'vitest';
import { draftCoverAndRecruiterNote } from '../src/tailoring/outreach-drafter';
import { restitchCvForJob, restitchCvForJobV2 } from '../src/tailoring/restitcher';
import { computeCanonicalAtsScore, evaluateCompiledCvAts } from '../src/tailoring/ats-verifier';
import { computeAtsScore, verifyAccentAngle } from '../src/tailoring/restitcher-helpers';
import { DEFAULT_ANSWER_VAULT } from '../src/types/studio-v3';
import { evaluatePostingGeography } from '../src/scoring/location-match';
import { expandAdjacentJobProfiles, parseOpenEndedIntent } from '../src/tailoring/role-expander';
import { upgradeBaseCvToV2, type BaseCvProfile, type PortalJob, type ProfileLoop } from '../src/types';

function makeInfraCv(overrides: Partial<BaseCvProfile> = {}): BaseCvProfile {
  return {
    fullName: 'Arjun Mehta',
    headline: 'Senior Infrastructure Engineer',
    location: 'Singapore',
    email: 'arjun@example.com',
    summary: 'Infrastructure engineer with 8 years running AWS, Terraform, Docker, and database reliability in zero-trust cloud environments.',
    skills: ['AWS', 'Terraform', 'Docker', 'Kubernetes', 'Linux', 'Python', 'PostgreSQL'],
    education: 'B.Eng. Computer Engineering',
    languages: ['English'],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Senior Infrastructure Engineer',
        company: 'Meridian Cloud',
        period: '2021 – Present',
        location: 'Singapore',
        bullets: [
          'Automated AWS and Terraform landing zones across 4 production regions cutting provisioning time by 60%.',
          'Operated Docker and Kubernetes clusters serving 180 internal engineers at 99.98% uptime.',
        ],
      },
      {
        id: 'exp-2',
        roleTitle: 'Platform Reliability Engineer',
        company: 'Harbor Pay',
        period: '2018 – 2021',
        location: 'Singapore',
        bullets: [
          'Tuned PostgreSQL indexes and Linux kernel parameters lowering query CPU utilization by 35%.',
        ],
      },
    ],
    sourceFileName: 'arjun_mehta.pdf',
    updatedAt: '2026-12-20T00:00:00Z',
    ...overrides,
  };
}

function makeJob(requiredSkills: readonly string[]): PortalJob {
  return {
    id: 'job-data-1',
    title: 'Senior Data Platform Engineer',
    company: 'Northwind Analytics',
    location: 'Remote',
    countryCode: 'SG',
    workMode: 'remote',
    salaryLabel: 'SGD 180k–210k',
    salaryMinUsd: 160000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '1d ago',
    matchedLoopId: 'suggested-data-engineering',
    matchScore: 62,
    matchReasons: ['Partial skill overlap'],
    requiredSkills: [...requiredSkills],
    descriptionSummary: 'Own streaming ingestion, warehouse modeling, and analytics systems.',
    sourceUrl: 'https://boards.greenhouse.io/northwind/jobs/1',
    status: 'discovered',
  };
}

const BANNED_DATA_WORDS = ['streaming', 'ingestion', 'warehouse', 'modeling', 'pipelines'] as const;

describe('UAT-1 fact-locked role expander and verifyAccentAngle', () => {
  it('never injects unverified streaming/warehouse/modeling/pipelines claims when expanding a Data profile', () => {
    const cv = makeInfraCv();
    const intent = parseOpenEndedIntent('Open to data engineer and analytics roles', cv);
    const suggestions = expandAdjacentJobProfiles(cv, [], intent);

    expect(suggestions.length).toBeGreaterThan(0);
    const dataLoop = suggestions.find((l) => l.id === 'suggested-data-engineering') ?? suggestions[0]!;
    const job = makeJob(['Python', 'PostgreSQL', 'Spark', 'Kafka', 'Airflow']);
    const packet = restitchCvForJob(cv, dataLoop, job);
    const v2Overlay = restitchCvForJobV2(upgradeBaseCvToV2(cv), job, { loop: dataLoop });
    const draft = draftCoverAndRecruiterNote(cv, dataLoop, job, packet);

    const combined = [
      ...suggestions.map((l) => l.accentAngle),
      dataLoop.accentAngle,
      packet.tailoredSummary,
      v2Overlay.tailoredSummary,
      draft.coverLetterBody,
      draft.recruiterColdNote,
      JSON.stringify(packet.screeningQa),
      JSON.stringify(v2Overlay.screeningQa),
    ].join('\n').toLowerCase();

    for (const banned of BANNED_DATA_WORDS) {
      expect(combined).not.toContain(banned);
    }

    for (const loop of suggestions) {
      if (loop.accentAngle) {
        const parts = loop.accentAngle.split(',').map((s) => s.trim());
        expect(parts.length).toBeGreaterThanOrEqual(2);
        expect(parts.length).toBeLessThanOrEqual(3);
        for (const skill of parts) {
          expect(cv.skills).toContain(skill);
        }
      }
    }
  });

  it('returns empty accentAngle when fewer than 2 verified skills match a track', () => {
    const sparseCv = makeInfraCv({
      summary: 'Operations generalist.',
      skills: ['Linux'],
      experiences: [{ id: 'e1', roleTitle: 'Ops Engineer', company: 'Acme', period: '2022–2025', location: 'Remote', bullets: ['Supported Linux servers.'] }],
    });
    const suggestions = expandAdjacentJobProfiles(sparseCv, []);
    for (const loop of suggestions) {
      expect(loop.accentAngle).toBe('');
    }
  });

  it('rejects unverified domain buzzwords and substring false positives in verifyAccentAngle', () => {
    const cv = makeInfraCv();
    expect(verifyAccentAngle('Streaming ingestion, warehouse modeling', cv)).toBe(false);
    expect(verifyAccentAngle('High-throughput APIs, distributed systems, and reliable data pipelines', cv)).toBe(false);
    expect(verifyAccentAngle('kafka', cv)).toBe(false);
    expect(verifyAccentAngle('rust', cv)).toBe(false); // must not match "zero-trust"
    expect(verifyAccentAngle('data', cv)).toBe(false); // must not match "database"
    expect(verifyAccentAngle('and for the role', cv)).toBe(false);
    expect(verifyAccentAngle('AWS, Terraform, PostgreSQL', cv)).toBe(true);
  });

  it('does not leak an unverified accentAngle into summary, cover letter, or screening Q&A', () => {
    const cv = makeInfraCv();
    const originalSummary = cv.summary;
    const poisonedLoop: ProfileLoop = {
      id: 'loop-data',
      name: 'Data Engineering',
      roleTitles: ['Senior Data Engineer'],
      targetCountries: ['SG'],
      workModes: ['remote'],
      minSalaryUsd: 160000,
      currency: 'SGD',
      stretchMode: 'smart_restitch',
      autopilotMode: 'dream_review',
      dreamThreshold: 90,
      dailyLimit: 8,
      visaSponsorshipNeeded: false,
      isActive: true,
      highlightedSkills: ['Python', 'PostgreSQL'],
      accentAngle: 'Streaming ingestion, warehouse modeling, and high-volume data pipelines',
      stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    };
    const job = makeJob(['Python', 'PostgreSQL', 'Spark', 'Kafka', 'Airflow']);
    const packet = restitchCvForJob(cv, poisonedLoop, job);
    const draft = draftCoverAndRecruiterNote(cv, poisonedLoop, job, packet);
    const combined = [
      packet.tailoredSummary,
      draft.coverLetterBody,
      draft.recruiterColdNote,
      JSON.stringify(packet.screeningQa),
    ].join('\n').toLowerCase();

    expect(cv.summary).toBe(originalSummary);
    for (const banned of BANNED_DATA_WORDS) {
      expect(combined).not.toContain(banned);
    }
  });
});

describe('UAT-1 honest computeAtsScore', () => {
  it('strictly caps score when required JD skills are missing and stays conservative when empty', () => {
    const job5 = makeJob(['AWS', 'Terraform', 'Rust', 'Kafka', 'Go']);

    const zeroMatch = computeAtsScore(3, job5, 0, 0);
    const twoOfFive = computeAtsScore(4, job5, 2, 2); // 40%
    const threeOfFive = computeAtsScore(4, job5, 3, 3); // 60%
    const fourOfFive = computeAtsScore(4, job5, 4, 4); // 80%
    const allFive = computeAtsScore(4, job5, 4, 5); // 100%
    const emptyReq = computeAtsScore(6, makeJob([]), 0, 0);

    expect(zeroMatch).toBe(0);
    expect(computeCanonicalAtsScore({ expCount: 4, totalRequiredCount: 5, matchedRequiredCount: 0, failedStructuralCount: 0 })).toBe(0);
    expect(twoOfFive).toBeLessThanOrEqual(68);
    expect(twoOfFive).toBeGreaterThanOrEqual(45);
    expect(threeOfFive).toBeLessThanOrEqual(78);
    expect(fourOfFive).toBeLessThanOrEqual(78);
    expect(fourOfFive).toBeLessThan(90);
    expect(allFive).toBeGreaterThanOrEqual(90);
    expect(emptyReq).toBeLessThanOrEqual(75);
  });

  it('deduplicates required skills so duplicate tags cannot inflate score', () => {
    const dupJob = makeJob(['AWS', 'aws', 'Rust', 'Kafka', 'Go']);
    const score = computeAtsScore(4, dupJob, 1, 1);
    expect(score).toBeLessThanOrEqual(68);
  });

  it('produces identical ATS score across restitchCvForJob, restitchCvForJobV2, and evaluateCompiledCvAts', () => {
    const cv = makeInfraCv({ skills: ['Python', 'Linux'], experiences: [{ id: 'e1', roleTitle: 'Network Engineer', company: 'Core', period: '2022–Present', location: 'Singapore', bullets: ['Operated optical networks.'] }] });
    const loop: ProfileLoop = {
      id: 'loop-net', name: 'Network Ops', roleTitles: ['Network Engineer'], targetCountries: ['SG'],
      workModes: ['onsite'], minSalaryUsd: 120000, currency: 'SGD', stretchMode: 'smart_restitch',
      autopilotMode: 'copilot', dreamThreshold: 90, dailyLimit: 5, visaSponsorshipNeeded: false,
      isActive: true, highlightedSkills: ['Python', 'Linux'], accentAngle: '',
      stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    };
    const job = makeJob(['Juniper', 'Cisco', 'DWDM', 'BGP', 'Python', 'Linux']);
    const packet = restitchCvForJob(cv, loop, job, { vault: DEFAULT_ANSWER_VAULT });
    const v2Overlay = restitchCvForJobV2(upgradeBaseCvToV2(cv), job, { loop, vault: DEFAULT_ANSWER_VAULT });
    const atsEval = evaluateCompiledCvAts(
      { baseCv: cv, loop, packet, archetype: 'apac_metrics_a4', theme: 'classic_engineering', vault: DEFAULT_ANSWER_VAULT },
      { matchedKeywords: ['Python', 'Linux'], missingKeywords: ['Juniper', 'Cisco', 'DWDM', 'BGP'] },
    );
    const direct = computeCanonicalAtsScore({ expCount: 1, totalRequiredCount: 6, matchedRequiredCount: 2, failedStructuralCount: 1 });
    expect(packet.atsCompatibilityScore).toBe(direct);
    expect(v2Overlay.atsCompatibilityScore).toBe(direct);
    expect(atsEval.score).toBe(direct);

    const unknownWw = { ...makeJob(['Python']), countryCode: 'WW', workMode: 'onsite' as const, location: 'Location not specified' };
    expect(evaluatePostingGeography(loop, unknownWw).locationLabel).not.toContain('(WW)');
    expect(evaluatePostingGeography(loop, unknownWw).locationLabel).toContain('location unknown');
  });

  it('returns <= 75 and never 100 when evaluateCompiledCvAts has no JD coverage', () => {
    const cv = makeInfraCv();
    const loop: ProfileLoop = {
      id: 'loop-infra', name: 'Infra', roleTitles: ['Infrastructure Engineer'], targetCountries: ['SG'],
      workModes: ['remote'], minSalaryUsd: 140000, currency: 'SGD', stretchMode: 'smart_restitch',
      autopilotMode: 'copilot', dreamThreshold: 90, dailyLimit: 5, visaSponsorshipNeeded: false,
      isActive: true, highlightedSkills: ['AWS', 'Terraform'], accentAngle: '',
      stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    };
    const packet = restitchCvForJob(cv, loop, makeJob([]), { vault: DEFAULT_ANSWER_VAULT });
    const noJdEval = evaluateCompiledCvAts(
      { baseCv: cv, loop, packet, archetype: 'apac_metrics_a4', theme: 'classic_engineering', vault: DEFAULT_ANSWER_VAULT },
      undefined,
    );
    expect(noJdEval.score).toBeLessThanOrEqual(75);
    expect(noJdEval.score).not.toBe(100);
  });
});
