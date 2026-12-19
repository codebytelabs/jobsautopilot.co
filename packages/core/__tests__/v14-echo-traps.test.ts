import { describe, expect, it } from 'vitest';
import {
  detectEchoTraps,
  draftCoverAndRecruiterNote,
  restitchCvForJob,
} from '../src/tailoring';
import type { BaseCvProfile, PortalJob, ProfileLoop } from '../src/types/autopilot';

function makeCv(): BaseCvProfile {
  return {
    fullName: 'Jordan Vance',
    headline: 'Principal Backend Engineer',
    location: 'Singapore',
    summary: 'Built distributed Go and PostgreSQL payment ledgers sustaining 12k RPS at 99.99% uptime.',
    skills: ['Go', 'PostgreSQL', 'Kafka', 'Docker', 'SQL'],
    education: 'BSc Computer Science, NUS',
    languages: ['English'],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Staff Backend Engineer',
        company: 'ClearPay',
        period: '2021 - Present',
        location: 'Singapore',
        bullets: [
          'Cut p99 settlement latency by 42% after re-architecting Go and Kafka consumer groups.',
          'Migrated 18 TB PostgreSQL ledger shards with zero downtime and automated failover drills.',
        ],
      },
    ],
    sourceFileName: 'cv.pdf',
    updatedAt: '2026-12-01T00:00:00Z',
  };
}

function makeLoop(): ProfileLoop {
  return {
    id: 'loop-backend',
    name: 'Distributed Backend APAC',
    roleTitles: ['Staff Backend Engineer', 'Principal Backend Engineer'],
    targetCountries: ['SG'],
    workModes: ['hybrid', 'remote'],
    minSalaryUsd: 160000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 88,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Go', 'Kafka', 'PostgreSQL'],
    accentAngle: 'low-latency payment reliability and shard resilience',
    stats: { matchedCount: 1, restitchedCount: 1, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

function makeJob(summary?: string, requiredSkills?: string[]): PortalJob {
  return {
    id: 'job-1',
    title: 'Principal Distributed Systems Engineer',
    company: 'Apex Clearing',
    location: 'Singapore',
    countryCode: 'SG',
    workMode: 'hybrid',
    salaryLabel: 'SGD 220k–260k',
    salaryMinUsd: 170000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: true,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '2h ago',
    matchedLoopId: 'loop-backend',
    matchScore: 94,
    matchReasons: ['Matches Go and Kafka'],
    requiredSkills: requiredSkills ?? ['Go', 'Kafka', 'PostgreSQL'],
    descriptionSummary:
      summary ?? 'Own global settlement pipelines, debug messy distributed transactions, and ship quickly across clusters.',
    sourceUrl: 'https://example.com/jobs/1',
    status: 'discovered',
  };
}

describe('V14-03 echo-trap-detector', () => {
  it('flags verbatim 5+ word phrase lifts from the posting', () => {
    const report = detectEchoTraps({
      draftText: 'I build resilient multi region clearing pipelines nightly with strict SLAs.',
      postingText: 'You will build resilient multi region clearing pipelines nightly for banking partners.',
    });
    expect(report.clean).toBe(false);
    expect(report.phraseLifts.length).toBe(1);
    expect(report.phraseLifts[0]?.phrase).toBe('build resilient multi region clearing pipelines nightly');
    expect(report.phraseLifts[0]?.kind).toBe('phrase_lift');
    expect(report.score).toBeLessThan(100);
    expect(report.summaryLabel).toBe('1 Phrase Lift · 0 AI Clichés');
  });

  it('exempts stock filler phrases and multi-word hard keywords', () => {
    const report = detectEchoTraps({
      draftText: 'I work closely with the team and operate AlwaysOn Availability Groups in production.',
      postingText: 'Work closely with the team to operate AlwaysOn Availability Groups across regions.',
      hardKeywords: ['AlwaysOn Availability Groups'],
    });
    expect(report.clean).toBe(true);
    expect(report.phraseLifts).toHaveLength(0);
    expect(report.score).toBe(100);
    expect(report.summaryLabel).toBe('0 Phrase Lifts · 0 AI Clichés');
  });

  it('flags informal posting voice echoes only when mirrored and always flags AI cliches with suggestions', () => {
    const echoed = detectEchoTraps({
      draftText: 'I am thrilled to apply and fix messy data pipelines with my proven track record to delve deeper.',
      postingText: 'Join us to fix messy billing workflows and ship quickly.',
    });
    expect(echoed.clean).toBe(false);
    const phrases = echoed.voiceAndAiTells.map((h) => h.phrase);
    expect(phrases).toContain('messy');
    expect(phrases).toContain('thrilled to apply');
    expect(phrases).toContain('proven track record');
    expect(phrases).toContain('delve');
    for (const hit of echoed.voiceAndAiTells) {
      expect(hit.suggestion.length).toBeGreaterThan(10);
    }

    const notEchoed = detectEchoTraps({
      draftText: 'I cleaned up messy legacy queues before migrating to Kafka.',
      postingText: 'Own settlement reliability and PostgreSQL capacity planning.',
    });
    expect(notEchoed.voiceAndAiTells.map((h) => h.phrase)).not.toContain('messy');
  });

  it('generates clean forward-looking cover letters with zero echo traps or AI cliches', () => {
    const cv = makeCv();
    const loop = makeLoop();
    const job = makeJob();
    const packet = restitchCvForJob(cv, loop, job);
    const draft = draftCoverAndRecruiterNote(cv, loop, job, packet);

    const report = detectEchoTraps({
      draftText: draft.coverLetterBody,
      postingText: `${job.title} ${job.descriptionSummary}`,
      hardKeywords: [job.title, ...job.requiredSkills],
    });
    expect(report.clean).toBe(true);
    expect(report.summaryLabel).toBe('0 Phrase Lifts · 0 AI Clichés');
    expect(draft.coverLetterBody).not.toMatch(/thrilled to apply|excited to apply|proven track record|writing to express my interest/i);
    expect(draft.coverLetterBody).toContain(job.company);
    expect(draft.coverLetterBody).toContain('day-one');
  });
});
