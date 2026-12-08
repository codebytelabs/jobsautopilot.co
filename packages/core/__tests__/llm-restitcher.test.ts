import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  rewriteBulletsWithFactLock,
  verifyRestitchedBullet,
} from '../src/tailoring/llm-restitcher';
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
    skills: ['Go', 'TypeScript', 'PostgreSQL', 'Python', 'RAG', 'Evals', 'Kafka'],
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
          'Built PostgreSQL failover automation lowering infrastructure spend by $420k annually.',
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

function makeLoop(): ProfileLoop {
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
    highlightedSkills: ['Go', 'Kafka', 'PostgreSQL'],
    accentAngle: 'Distributed Go pipelines and sub-40ms p99 reliability',
    stats: { matchedCount: 12, restitchedCount: 8, autoAppliedCount: 5, needsActionCount: 1, repliesCount: 2 },
  };
}

function makeJob(): PortalJob {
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
    requiredSkills: ['Go', 'Kafka', 'PostgreSQL', 'Rust', 'Kubernetes'],
    descriptionSummary: 'Scale distributed backend systems.',
    sourceUrl: 'https://jobs.ashbyhq.com/linear/1',
    status: 'discovered',
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('llm-restitcher (MR-01)', () => {
  it('runs deterministic offline mode when no provider or API key is configured', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    vi.stubEnv('GEMINI_API_KEY', '');

    const out = await rewriteBulletsWithFactLock({
      baseCv: makeBaseCv(),
      loop: makeLoop(),
      job: makeJob(),
    });

    expect(out.mode).toBe('deterministic_verified');
    expect(out.revertedCount).toBe(0);
    expect(out.matchedKeywords).toEqual(expect.arrayContaining(['Go', 'Kafka', 'PostgreSQL']));
    expect(out.matchedKeywords).not.toContain('Rust');
    expect(RestitchedCvPacketSchema.safeParse(out.packet).success).toBe(true);
  });

  it('reverts 100% of adversarial hallucinations (+300% revenue, Rust, Kubernetes, world-class)', async () => {
    const baseCv = makeBaseCv();
    const out = await rewriteBulletsWithFactLock(
      { baseCv, loop: makeLoop(), job: makeJob() },
      async ({ bullet }) =>
        `Delivered world-class Rust and Kubernetes services driving +300% revenue beyond ${bullet}`,
    );

    expect(out.mode).toBe('llm_verified');
    expect(out.revertedCount).toBe(out.packet.bulletDiffs.length);
    for (const diff of out.packet.bulletDiffs) {
      expect(diff.restitchedBullet).not.toContain('+300%');
      expect(diff.restitchedBullet).not.toContain('Rust');
      expect(diff.restitchedBullet).not.toContain('Kubernetes');
      expect(diff.restitchedBullet).not.toContain('world-class');
      expect(verifyRestitchedBullet(diff.originalBullet, diff.restitchedBullet, baseCv).ok).toBe(true);
    }
  });

  it('preserves valid phrasing polish that stays grounded in original facts', async () => {
    const baseCv = makeBaseCv();
    const out = await rewriteBulletsWithFactLock(
      { baseCv, loop: makeLoop(), job: makeJob() },
      async ({ bullet }) => {
        if (bullet.includes('Go and Kafka')) {
          return 'Architected distributed Go and Kafka payment pipelines: cut p99 latency from 180ms to 32ms and handled 45k req/s at 99.99% uptime.';
        }
        return bullet;
      },
    );

    expect(out.mode).toBe('llm_verified');
    expect(out.revertedCount).toBe(0);
    const goDiff = out.packet.bulletDiffs.find((d) => d.originalBullet.includes('Go and Kafka'));
    expect(goDiff?.restitchedBullet).toContain('cut p99 latency from 180ms to 32ms and handled 45k req/s');
  });

  it('falls back safely and increments revertedCount when provider throws', async () => {
    const out = await rewriteBulletsWithFactLock(
      { baseCv: makeBaseCv(), loop: makeLoop(), job: makeJob() },
      async () => {
        throw new Error('Upstream timeout');
      },
    );

    expect(out.mode).toBe('llm_verified');
    expect(out.revertedCount).toBe(out.packet.bulletDiffs.length);
    expect(RestitchedCvPacketSchema.safeParse(out.packet).success).toBe(true);
  });
});
