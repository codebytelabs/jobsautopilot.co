import { describe, expect, it } from 'vitest';
import { parseCvTier1 } from '../src/cv-extract/tier1-parser';
import { buildCanonicalCvDocument } from '../src/tailoring/cv-document';
import { draftCoverAndRecruiterNote } from '../src/tailoring/outreach-drafter';
import { restitchCvForJob, restitchCvForJobV2, verifyAccentAngle } from '../src/tailoring/restitcher';
import { upgradeBaseCvToV2, type BaseCvProfile, type PortalJob, type ProfileLoop } from '../src/types';
import { DEFAULT_ANSWER_VAULT } from '../src/types/studio-v3';

function makeArjunCv(): BaseCvProfile {
  return {
    fullName: 'Arjun Mehta',
    headline: 'Senior Infrastructure Engineer',
    location: 'Singapore',
    email: 'arjun.mehta@example.com',
    summary: 'Infrastructure engineer with 8 years running AWS, Terraform, Docker, and PostgreSQL reliability platforms in Singapore.',
    skills: ['AWS', 'Terraform', 'Docker', 'PostgreSQL', 'Python', 'Linux', 'Kubernetes', 'Observability'],
    education: 'B.Eng. Computer Engineering — NUS',
    languages: ['English'],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Senior Infrastructure Engineer',
        company: 'Meridian Cloud',
        period: '2021 – Present',
        location: 'Singapore',
        bullets: [
          'Built Python and PostgreSQL deployment automation reducing release failures by 41%.',
          'Automated AWS and Terraform landing zones across 4 production regions cutting provisioning time by 60%.',
          'Operated Docker and Kubernetes clusters with Observability dashboards serving 180 internal engineers.',
        ],
      },
      {
        id: 'exp-2',
        roleTitle: 'Backend Systems Engineer',
        company: 'Harbor Pay',
        period: '2018 – 2021',
        location: 'Singapore',
        bullets: [
          'Maintained Python and Linux billing workers reconciling 1.2M daily ledger entries.',
          'Tuned PostgreSQL indexes and connection pooling lowering query CPU utilization by 35%.',
        ],
      },
    ],
    sourceFileName: 'arjun_mehta.pdf',
    updatedAt: '2026-12-20T00:00:00Z',
  };
}

function makeLoop(overrides: Partial<ProfileLoop> = {}): ProfileLoop {
  return {
    id: 'loop-infra',
    name: 'Senior Infrastructure',
    roleTitles: ['Senior Infrastructure Engineer', 'SRE'],
    targetCountries: ['SG'],
    workModes: ['hybrid', 'remote'],
    minSalaryUsd: 180000,
    currency: 'SGD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 92,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['AWS', 'Terraform', 'Docker'],
    accentAngle: 'High-throughput distributed Go APIs, zero-loss Kafka pipelines, and sub-25ms p99 latency',
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
    ...overrides,
  };
}

function makeJob(overrides: Partial<PortalJob> = {}): PortalJob {
  return {
    id: 'job-cf',
    title: 'Senior Infrastructure Engineer',
    company: 'Cloudflare',
    location: 'Hybrid',
    countryCode: 'SG',
    workMode: 'hybrid',
    salaryLabel: 'SGD 180k–220k',
    salaryMinUsd: 180000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '1d ago',
    matchedLoopId: 'loop-infra',
    matchScore: 84,
    matchReasons: ['Infra alignment'],
    requiredSkills: ['AWS', 'Terraform', 'Rust', 'Kafka', 'PostgreSQL'],
    descriptionSummary: 'Operate resilient global edge infrastructure and PostgreSQL services.',
    sourceUrl: 'https://boards.greenhouse.io/cloudflare/jobs/1',
    status: 'discovered',
    ...overrides,
  };
}

describe('V15-01 fact-lock integrity', () => {
  it('blocks all seeded fabrications from summary, CV, cover letter, and Q&A', () => {
    const cv = makeArjunCv();
    const loop = makeLoop();
    const job = makeJob();
    const packet = restitchCvForJob(cv, loop, job);
    const doc = buildCanonicalCvDocument({ baseCv: cv, packet, archetype: 'apac_metrics_a4', vault: DEFAULT_ANSWER_VAULT });
    const draft = draftCoverAndRecruiterNote(cv, loop, job, packet);
    const combined = [
      packet.tailoredHeadline,
      packet.tailoredSummary,
      JSON.stringify(packet.screeningQa),
      JSON.stringify(doc),
      draft.coverLetterBody,
      draft.recruiterColdNote,
    ].join('\n');

    for (const banned of ['Kafka', 'Redis', 'gRPC', 'p99', 'zero-loss', 'San Francisco', 'USD 140,000', 'hybrid work in Hybrid', 'Authorized to work', '30 days']) {
      expect(combined).not.toContain(banned);
    }
    expect(packet.tailoredSummary).toContain(cv.summary);
    expect(doc.summary).toContain(cv.summary);
    expect(draft.coverLetterBody).toContain('I’d welcome the chance to discuss the role and share more about this work.');
  });

  it('rejects ungrammatical leveraging accentAngle and preserves exact SGD currency & honest empty vault Q&A', () => {
    const cv = makeArjunCv();
    const loop = makeLoop({ accentAngle: 'Senior Infrastructure Engineer leveraging AWS, Terraform' });
    const packet = restitchCvForJob(cv, loop, makeJob());
    const salaryQa = packet.screeningQa.find((q) => q.id.startsWith('qa-salary'));
    const visaQa = packet.screeningQa.find((q) => q.id.startsWith('qa-visa'));

    expect(packet.tailoredSummary.toLowerCase()).not.toContain('leveraging');
    expect(packet.tailoredSummary.toLowerCase()).not.toContain('focused on senior infrastructure engineer');
    expect(salaryQa?.question).toContain('(SGD)');
    expect(salaryQa?.answer).toContain('SGD 180,000');
    expect(salaryQa?.answer).not.toContain('USD');
    expect(salaryQa?.answer).not.toContain('aligned with');
    expect(visaQa?.answer).toContain('Needs your answer');
    expect(visaQa?.answer).not.toMatch(/\b(yes|no)\b/i);
    expect(visaQa?.needsHumanInput).toBe(true);

    const noCompPacket = restitchCvForJob(cv, makeLoop({ minSalaryUsd: 0 }), makeJob());
    expect(noCompPacket.screeningQa.find((q) => q.id.startsWith('qa-salary'))?.answer).toContain('Needs your answer');
  });

  it('uses neutral closing for remote jobs regardless of candidate location and never invents San Francisco', () => {
    const cv = makeArjunCv();
    const loop = makeLoop();
    const remoteJob = makeJob({ location: 'Remote', workMode: 'remote' });
    const withLoc = draftCoverAndRecruiterNote(cv, loop, remoteJob, restitchCvForJob(cv, loop, remoteJob));
    expect(withLoc.coverLetterBody).toContain('I’d welcome the chance to discuss the role and share more about this work.');
    expect(withLoc.coverLetterBody).not.toContain('remote work from Singapore');

    const noLocCv = { ...cv, location: '' };
    const withoutLoc = draftCoverAndRecruiterNote(noLocCv, loop, remoteJob, restitchCvForJob(noLocCv, loop, remoteJob));
    expect(withoutLoc.coverLetterBody).not.toContain('San Francisco');
    expect(withoutLoc.coverLetterBody).toContain('I’d welcome the chance to discuss the role and share more about this work.');
  });

  it('verifies accentAngle strictly against baseCv facts and latency bounds', () => {
    const cv = makeArjunCv();
    expect(verifyAccentAngle('High-throughput distributed Go APIs, zero-loss Kafka pipelines, and sub-25ms p99 latency', cv)).toBe(false);
    expect(verifyAccentAngle('Senior Infrastructure Engineer leveraging AWS', cv)).toBe(false);
    expect(verifyAccentAngle('AWS and Terraform reliability platforms', cv)).toBe(true);

    const latencyCv = { ...cv, experiences: [{ ...cv.experiences[0]!, bullets: ['Cut p99 latency to 18ms in Go APIs.'] }] };
    expect(verifyAccentAngle('High-throughput distributed Go APIs and sub-25ms p99 reliability', latencyCv)).toBe(false);
    expect(verifyAccentAngle('Go APIs and sub-25ms p99 reliability', latencyCv)).toBe(true);
    expect(verifyAccentAngle('sub-10ms p99 reliability', latencyCv)).toBe(false);
  });
});

describe('V15-01 genuine per-loop re-ranking', () => {
  it('reorders skills, bulletDiffs, and canonical CV bullets differently across loops', () => {
    const cv = makeArjunCv();
    const job = makeJob({ requiredSkills: ['Kubernetes', 'Linux'] });
    const infraLoop = makeLoop({ id: 'loop-infra', name: 'Senior Infrastructure', roleTitles: ['Infrastructure Engineer'], highlightedSkills: ['AWS', 'Terraform', 'Docker'] });
    const backendLoop = makeLoop({ id: 'loop-backend', name: 'Backend & Distributed', roleTitles: ['Backend Systems Engineer'], highlightedSkills: ['PostgreSQL', 'Python'] });

    const infraPacket = restitchCvForJob(cv, infraLoop, job);
    const backendPacket = restitchCvForJob(cv, backendLoop, job);

    expect(infraPacket.reorderedSkills).not.toEqual(backendPacket.reorderedSkills);
    expect(infraPacket.bulletDiffs[0]?.id).toBe('exp-1-b1');
    expect(backendPacket.bulletDiffs[0]?.id).toBe('exp-2-b0');

    const infraDoc = buildCanonicalCvDocument({ baseCv: cv, packet: infraPacket, archetype: 'apac_metrics_a4' });
    const backendDoc = buildCanonicalCvDocument({ baseCv: cv, packet: backendPacket, archetype: 'apac_metrics_a4' });
    expect(infraDoc.experiences[0]?.bullets[0]).toContain('AWS and Terraform');
    expect(backendDoc.experiences[0]?.bullets[0]).toContain('Python and PostgreSQL');

    const v2 = upgradeBaseCvToV2(cv);
    const infraV2 = restitchCvForJobV2(v2, job, { loop: infraLoop });
    const backendV2 = restitchCvForJobV2(v2, job, { loop: backendLoop });
    expect(infraV2.experiences[0]?.bulletOrder[0]).not.toBe(backendV2.experiences[0]?.bulletOrder[0]);
  });
});

describe('V15-01 tier1 header location and work-auth extraction', () => {
  it('parses standalone cities and work-authorization labels from CV headers', () => {
    const sg = parseCvTier1('Arjun Mehta\nSenior Infrastructure Engineer\nSingapore\nSingapore Citizen\narjun@example.com\nExperience\n2021 - Present | Cloud Co\n- Built AWS systems.', 'arjun.txt');
    expect(sg.identity.location).toBe('Singapore');
    expect(sg.identity.workAuthorization).toBe('Singapore Citizen');

    const uk = parseCvTier1('Maya Lin\nLondon, UK | UK Citizen | maya@example.com\nSummary\nPlatform engineer.', 'maya.txt');
    expect(uk.identity.location).toBe('London, UK');
    expect(uk.identity.workAuthorization).toBe('UK Citizen');

    const de = parseCvTier1('Lukas Weber\nBerlin, Germany\nEU Work Authorized\nlukas@example.com', 'lukas.txt');
    expect(de.identity.location).toBe('Berlin, Germany');
    expect(de.identity.workAuthorization).toBe('EU Work Authorized');

    const jp = parseCvTier1('Kenji Sato\nTokyo, Japan\nkenji@example.com', 'kenji.txt');
    expect(jp.identity.location).toBe('Tokyo, Japan');

    const inCv = parseCvTier1('Priya Nair\nBengaluru, India | H-1B\npriya@example.com', 'priya.txt');
    expect(inCv.identity.location).toBe('Bengaluru, India');
    expect(inCv.identity.workAuthorization).toBe('H-1B');
  });
});
