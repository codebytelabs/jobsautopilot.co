import { describe, expect, it } from 'vitest';
import {
  buildInterviewPrepDossier,
  restitchCvForJob,
  type DomainPrepQuestion,
  type InterviewPrepDossier,
  type StarPromptCard,
} from '../src/tailoring';
import type {
  AppliedApplication,
  BaseCvProfile,
  PortalJob,
  ProfileLoop,
} from '../src/types/autopilot';

function makeBaseCv(): BaseCvProfile {
  return {
    fullName: 'Alex Rivera',
    headline: 'Principal Backend & AI Platform Engineer',
    location: 'San Francisco, US',
    summary: '7+ years building payment APIs and production LLM evaluation systems.',
    skills: ['Go', 'TypeScript', 'Kubernetes', 'PostgreSQL', 'Kafka'],
    education: 'B.S. Computer Science, UC Berkeley',
    languages: ['English'],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Staff Backend Engineer',
        company: 'ScalePay',
        period: '2022-2026',
        location: 'San Francisco',
        bullets: [
          'Architected Go and Kafka settlement pipelines handling 45k req/s at 99.99% uptime.',
          'Reduced p99 PostgreSQL query latency from 180ms to 32ms across ledger tables.',
        ],
      },
      {
        id: 'exp-2',
        roleTitle: 'Senior Platform Engineer',
        company: 'VectorFlow',
        period: '2020-2022',
        location: 'Remote',
        bullets: [
          'Built TypeScript orchestration gateway cutting average inference cost by 31%.',
          'Led Kubernetes multi-region failover lowering infrastructure spend by $420k annually.',
        ],
      },
    ],
    sourceFileName: 'alex_rivera.pdf',
    updatedAt: '2026-12-01T00:00:00Z',
  };
}

function makeLoop(): ProfileLoop {
  return {
    id: 'loop-backend',
    name: 'Senior Backend Engineer',
    roleTitles: ['Staff Infrastructure Engineer'],
    targetCountries: ['US'],
    workModes: ['remote'],
    minSalaryUsd: 180000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 90,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Go', 'Kafka', 'PostgreSQL'],
    accentAngle: 'High-throughput payment reliability',
    stats: { matchedCount: 6, restitchedCount: 4, autoAppliedCount: 2, needsActionCount: 1, repliesCount: 1 },
  };
}

function makeJob(requiredSkills: string[]): PortalJob {
  return {
    id: 'job-stripe',
    title: 'Staff Infrastructure Engineer',
    company: 'Stripe',
    location: 'San Francisco, US',
    countryCode: 'US',
    workMode: 'hybrid',
    salaryLabel: '$210k - $250k',
    salaryMinUsd: 210000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: true,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '2h ago',
    matchedLoopId: 'loop-backend',
    matchScore: 95,
    matchReasons: ['Go & Kafka match'],
    requiredSkills,
    descriptionSummary: 'Own core settlement throughput and low-latency reliability.',
    sourceUrl: 'https://boards.greenhouse.io/stripe/jobs/123',
    status: 'applied',
  };
}

function makeApplication(baseCv: BaseCvProfile, job: PortalJob): AppliedApplication {
  return {
    id: 'app-stripe',
    jobId: job.id,
    loopId: 'loop-backend',
    loopName: 'Senior Backend Engineer',
    company: job.company,
    roleTitle: job.title,
    location: job.location,
    salaryLabel: job.salaryLabel,
    atsProvider: job.atsProvider,
    matchScore: job.matchScore,
    stage: 'interview',
    appliedVia: 'autopilot_24_7',
    appliedAtLabel: '10m ago',
    latestNote: 'Invited to 45-min architecture screen.',
    restitchedPacket: restitchCvForJob(baseCv, makeLoop(), job),
    interviewPrepPoints: ['Discuss Go + Kafka settlement pipelines.'],
  };
}

describe('buildInterviewPrepDossier', () => {
  it('builds 4 STAR cards anchored strictly to verified Base CV bullets and employers', () => {
    const baseCv = makeBaseCv();
    const job = makeJob(['Go', 'Kafka', 'PostgreSQL', 'Rust']);
    const app = makeApplication(baseCv, job);
    const dossier: InterviewPrepDossier = buildInterviewPrepDossier(baseCv, app, job);

    expect(dossier.applicationId).toBe('app-stripe');
    expect(dossier.company).toBe('Stripe');
    expect(dossier.roleTitle).toBe('Staff Infrastructure Engineer');
    expect(dossier.behavioralCards).toHaveLength(4);
    expect(dossier.domainQuestions).toHaveLength(4);
    expect(dossier.questionsToAsk).toHaveLength(3);

    const allBaseBullets = new Set(baseCv.experiences.flatMap((exp) => exp.bullets));
    const validLabels = new Set(baseCv.experiences.map((exp) => `${exp.company} (${exp.period})`));

    dossier.behavioralCards.forEach((card: StarPromptCard, index: number) => {
      expect(card.id).toBe(`star-${index + 1}`);
      expect(allBaseBullets.has(card.verifiedBullet)).toBe(true);
      expect(card.groundedFactLabel).toMatch(/^F-00[1-4] · .+ \(.+\)$/);
      const suffix = card.groundedFactLabel.split(' · ')[1];
      expect(validLabels.has(suffix ?? '')).toBe(true);
      expect(card.talkingPoints.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('flags missing job requiredSkills with gapWarning true and verified skills with false', () => {
    const baseCv = makeBaseCv();
    const job = makeJob(['Go', 'Kafka', 'Rust', 'Terraform']);
    const app = makeApplication(baseCv, job);
    const dossier = buildInterviewPrepDossier(baseCv, app, job);

    const bySkill = new Map<string, DomainPrepQuestion>(
      dossier.domainQuestions.map((q) => [q.focusSkill, q]),
    );
    expect(bySkill.get('Rust')?.gapWarning).toBe(true);
    expect(bySkill.get('Terraform')?.gapWarning).toBe(true);
    expect(bySkill.get('Go')?.gapWarning).toBe(false);
    expect(bySkill.get('Kafka')?.gapWarning).toBe(false);
    expect(bySkill.get('Rust')?.question).toContain('not in your Base CV skills');
  });

  it('works cleanly without a job argument and with a minimal single-bullet Base CV', () => {
    const baseCv = makeBaseCv();
    const minimalCv: BaseCvProfile = {
      ...baseCv,
      experiences: [
        {
          id: 'exp-only',
          roleTitle: 'Backend Engineer',
          company: 'AcmePay',
          period: '2023-2026',
          location: 'Remote',
          bullets: ['Maintained Go webhooks processing 10k events/min.'],
        },
      ],
    };
    const job = makeJob(['Go', 'PostgreSQL']);
    const app = makeApplication(minimalCv, job);
    const dossier = buildInterviewPrepDossier(minimalCv, app, null);

    expect(dossier.behavioralCards).toHaveLength(4);
    expect(dossier.behavioralCards.every((c) => c.verifiedBullet === 'Maintained Go webhooks processing 10k events/min.')).toBe(true);
    expect(dossier.behavioralCards.every((c) => c.groundedFactLabel.includes('AcmePay (2023-2026)'))).toBe(true);
    expect(dossier.domainQuestions).toHaveLength(4);
    expect(dossier.domainQuestions.every((q) => q.gapWarning === false)).toBe(true);
    expect(dossier.questionsToAsk.every((q) => q.includes('Stripe'))).toBe(true);
  });
});
