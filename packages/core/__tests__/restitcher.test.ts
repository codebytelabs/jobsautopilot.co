import { describe, expect, it } from 'vitest';
import { scoreJobAgainstLoop } from '../src/scoring/loop-matcher';
import { verifyBulletFacts } from '../src/tailoring/fact-verifier';
import { restitchCvForJob } from '../src/tailoring/restitcher';
import {
  RestitchedCvPacketSchema,
  type BaseCvProfile,
  type PortalJob,
  type ProfileLoop,
} from '../src/types/autopilot';

function makeBaseCv(): BaseCvProfile {
  return {
    fullName: 'Alex Rivera',
    headline: 'Principal Backend & AI Platform Engineer',
    location: 'San Francisco, US',
    summary: '7+ years building high-throughput payment APIs and production LLM RAG systems.',
    skills: ['Go', 'TypeScript', 'Kubernetes', 'PostgreSQL', 'Python', 'RAG', 'Evals', 'Kafka'],
    education: 'B.S. Computer Science, UC Berkeley',
    languages: ['English'],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Staff Backend Engineer',
        company: 'ScalePay',
        period: '2022–2026',
        location: 'San Francisco',
        bullets: [
          'Architected distributed Go and Kafka payment pipelines handling 45k req/s at 99.99% uptime and cut p99 latency from 180ms to 32ms.',
          'Led Kubernetes multi-region failover lowering infrastructure spend by $420k annually.',
        ],
      },
      {
        id: 'exp-2',
        roleTitle: 'Senior AI Platform Engineer',
        company: 'VectorFlow',
        period: '2020–2022',
        location: 'Remote',
        bullets: [
          'Built Python RAG evaluation harness across 12k production prompts lifting grounded accuracy from 74% to 96.5%.',
          'Implemented TypeScript agent orchestration reducing average inference cost by 3.2x.',
        ],
      },
    ],
    sourceFileName: 'alex_rivera_cv.pdf',
    updatedAt: '2026-04-01T00:00:00Z',
  };
}

function makeBackendLoop(): ProfileLoop {
  return {
    id: 'loop-backend',
    name: 'Senior Backend Engineer',
    roleTitles: ['Senior Backend Engineer', 'Staff Infrastructure Engineer'],
    targetCountries: ['US', 'Remote'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 165000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'full_autopilot',
    dreamThreshold: 92,
    dailyLimit: 12,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Go', 'Kubernetes', 'Kafka', 'PostgreSQL'],
    accentAngle: 'Distributed Go pipelines and sub-40ms p99 reliability',
    stats: { matchedCount: 12, restitchedCount: 8, autoAppliedCount: 5, needsActionCount: 1, repliesCount: 2 },
  };
}

function makeAiLoop(): ProfileLoop {
  return {
    id: 'loop-ai',
    name: 'AI Platform Engineer',
    roleTitles: ['AI Platform Engineer', 'LLM Systems Engineer'],
    targetCountries: ['UK', 'NL', 'SG'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 155000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 92,
    dailyLimit: 10,
    visaSponsorshipNeeded: true,
    isActive: true,
    highlightedSkills: ['Python', 'RAG', 'Evals', 'TypeScript'],
    accentAngle: 'Production RAG pipelines, eval harnesses, and cost optimization',
    stats: { matchedCount: 9, restitchedCount: 6, autoAppliedCount: 2, needsActionCount: 2, repliesCount: 1 },
  };
}

function makeJob(overrides: Partial<PortalJob> = {}): PortalJob {
  return {
    id: 'job-1',
    title: 'Staff Backend Engineer',
    company: 'Linear',
    location: 'San Francisco / Remote',
    countryCode: 'US',
    workMode: 'remote',
    salaryLabel: '$180k–$220k',
    salaryMinUsd: 180000,
    atsProvider: 'Ashby',
    directAutoApplySupported: true,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '2h ago',
    matchedLoopId: 'loop-backend',
    matchScore: 93,
    matchReasons: ['Matches Senior Backend Loop'],
    requiredSkills: ['Go', 'Kubernetes', 'Kafka', 'Elixir', 'Terraform'],
    descriptionSummary: 'Scale distributed backend systems.',
    sourceUrl: 'https://jobs.ashbyhq.com/linear/1',
    status: 'discovered',
    ...overrides,
  };
}

describe('restitchCvForJob', () => {
  it('preserves 100% of original numbers and metrics in restitched bullets', () => {
    const packet = restitchCvForJob(makeBaseCv(), makeBackendLoop(), makeJob());
    const parsed = RestitchedCvPacketSchema.parse(packet);

    expect(parsed.bulletDiffs.length).toBeGreaterThan(0);
    for (const diff of parsed.bulletDiffs) {
      const originalMetrics = diff.originalBullet.match(/\d+(?:\.\d+)?[%$kKmMxs]*/g) ?? [];
      for (const metric of originalMetrics) {
        expect(diff.restitchedBullet).toContain(metric);
      }
      expect(diff.restitchedBullet).not.toContain('[');
      expect(diff.restitchedBullet).not.toContain(']');
      expect(verifyBulletFacts(diff.restitchedBullet, [diff.originalBullet]).passed).toBe(true);
      expect(diff.groundedFactLabel).toContain('Grounded in Base CV · ');
    }
  });

  it('emits zero bracket tags and never swaps authentic lead verbs for inflated scope verbs', () => {
    const cv = makeBaseCv();
    cv.experiences[0] = {
      ...cv.experiences[0]!,
      bullets: [
        'Helped migrate Go and Kafka payment pipelines cutting errors by 15%',
        '  •  supported   Kubernetes   multi-region failover lowering spend by $420k  ',
      ],
    };
    const packet = restitchCvForJob(cv, makeBackendLoop(), makeJob());
    expect(packet.tailoredHeadline).not.toMatch(/[[\]]/);
    expect(packet.tailoredSummary).not.toMatch(/[[\]]/);
    for (const diff of packet.bulletDiffs) {
      expect(diff.restitchedBullet).not.toMatch(/[[\]]/);
      expect(verifyBulletFacts(diff.restitchedBullet, [diff.originalBullet]).passed).toBe(true);
    }
    const helped = packet.bulletDiffs.find((d) => d.originalBullet.includes('Helped'));
    const supported = packet.bulletDiffs.find((d) => d.originalBullet.includes('supported'));
    expect(helped?.restitchedBullet.startsWith('Helped ')).toBe(true);
    expect(supported?.restitchedBullet).toBe('Supported Kubernetes multi-region failover lowering spend by $420k.');
    for (const inflated of ['Architected', 'Spearheaded', 'Orchestrated', 'Operationalized']) {
      expect(helped?.restitchedBullet).not.toContain(inflated);
      expect(supported?.restitchedBullet).not.toContain(inflated);
    }
  });

  it('never leaks unowned job skills into reorderedSkills, matchedKeywords, or diffs', () => {
    const cv = makeBaseCv();
    const job = makeJob({
      requiredSkills: ['Go', 'Kafka', 'Elixir', 'Terraform', 'COBOL'],
    });
    const loop = makeBackendLoop();
    const packet = restitchCvForJob(cv, loop, job);

    expect(packet.reorderedSkills).not.toContain('Elixir');
    expect(packet.reorderedSkills).not.toContain('Terraform');
    expect(packet.reorderedSkills).not.toContain('COBOL');
    expect(new Set(packet.reorderedSkills)).toEqual(new Set(cv.skills));
    expect(packet.reorderedSkills.slice(0, 2)).toEqual(['Go', 'Kafka']);
    for (const diff of packet.bulletDiffs) {
      expect(diff.matchedKeywords).not.toContain('Elixir');
      expect(diff.matchedKeywords).not.toContain('Terraform');
      expect(diff.restitchedBullet).not.toContain('Elixir');
    }
  });

  it('produces distinct tailoredHeadline, bullet order, and screening QA across loops', () => {
    const cv = makeBaseCv();
    const sharedJob = makeJob({
      title: 'Staff Platform Engineer',
      requiredSkills: ['Go', 'Kubernetes', 'Python', 'RAG'],
    });

    const backendPacket = restitchCvForJob(cv, makeBackendLoop(), sharedJob);
    const aiPacket = restitchCvForJob(cv, makeAiLoop(), sharedJob);

    expect(backendPacket.tailoredHeadline).not.toBe(aiPacket.tailoredHeadline);
    expect(backendPacket.tailoredHeadline).toContain('Senior Backend Engineer');
    expect(aiPacket.tailoredHeadline).toContain('AI Platform Engineer');
    expect(backendPacket.bulletDiffs[0]?.experienceLabel).toContain('ScalePay');
    expect(aiPacket.bulletDiffs[0]?.experienceLabel).toContain('VectorFlow');
    expect(backendPacket.screeningQa.find((q) => q.id.startsWith('qa-visa'))?.answer).toContain('Needs your answer');
    expect(backendPacket.screeningQa.find((q) => q.id.startsWith('qa-visa'))?.needsHumanInput).toBe(true);
    expect(aiPacket.screeningQa.find((q) => q.id.startsWith('qa-visa'))?.answer).toContain('Needs your answer');
    expect(aiPacket.screeningQa.find((q) => q.id.startsWith('qa-visa'))?.answer).not.toMatch(/\b(yes|no)\b/i);
    expect(aiPacket.screeningQa.find((q) => q.id.startsWith('qa-visa'))?.needsHumanInput).toBe(true);
  });
});

describe('scoreJobAgainstLoop', () => {
  it('returns deterministic 0..100 score and 3 concise consumer reasons', () => {
    const cv = makeBaseCv();
    const backendLoop = makeBackendLoop();
    const aiLoop = makeAiLoop();
    const backendJob = makeJob();

    const first = scoreJobAgainstLoop(cv, backendLoop, backendJob);
    const second = scoreJobAgainstLoop(cv, backendLoop, backendJob);
    const crossLoop = scoreJobAgainstLoop(cv, aiLoop, backendJob);

    expect(first).toEqual(second);
    expect(first.score).toBeGreaterThanOrEqual(0);
    expect(first.score).toBeLessThanOrEqual(100);
    expect(first.reasons).toHaveLength(3);
    expect(first.score).toBeGreaterThan(crossLoop.score);
    expect(first.reasons[0]).toContain('Senior Backend Engineer');
  });
});
