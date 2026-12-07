import { describe, expect, it } from 'vitest';
import { draftCoverAndRecruiterNote, detectSkillBridges } from '../src/tailoring/outreach-drafter';
import { restitchCvForJob } from '../src/tailoring/restitcher';
import { expandAdjacentJobProfiles, parseOpenEndedIntent } from '../src/tailoring/role-expander';
import {
  CoverNoteDraftSchema,
  OpenEndedIntentSchema,
  ProfileLoopSchema,
  type BaseCvProfile,
  type PortalJob,
  type ProfileLoop,
} from '../src/types/autopilot';

function makeCv(): BaseCvProfile {
  return {
    fullName: 'Priya Nair',
    headline: 'Staff Backend & AI Platform Engineer',
    location: 'Singapore, SG',
    summary: '8+ years shipping distributed Go services, Docker deployments, and Python RAG evaluation pipelines.',
    skills: ['Go', 'Python', 'TypeScript', 'Docker', 'Kafka', 'PostgreSQL', 'RAG', 'Evals', 'React'],
    education: 'B.Eng. Computer Engineering, NUS',
    languages: ['English'],
    experiences: [
      {
        id: 'exp-1',
        roleTitle: 'Staff Backend Engineer',
        company: 'FinStream',
        period: '2022–2026',
        location: 'Singapore',
        bullets: [
          'Architected Go and Kafka settlement pipelines handling 38k req/s at 99.98% uptime.',
          'Hardened PostgreSQL multi-tenant RLS isolation and OAuth token verification cutting auth errors by 44%.',
        ],
      },
      {
        id: 'exp-2',
        roleTitle: 'Senior AI Platform Engineer',
        company: 'VectraLabs',
        period: '2020–2022',
        location: 'Remote',
        bullets: [
          'Built Python RAG evaluation suite across 9k prompts improving grounded accuracy from 76% to 95%.',
        ],
      },
    ],
    sourceFileName: 'priya_nair_cv.pdf',
    updatedAt: '2026-04-01T00:00:00Z',
  };
}

function makeBackendLoop(): ProfileLoop {
  return {
    id: 'loop-backend',
    name: 'Senior Backend Engineer',
    roleTitles: ['Senior Backend Engineer', 'Distributed Systems Engineer'],
    targetCountries: ['SG', 'UK'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 160000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 90,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Go', 'Kafka', 'PostgreSQL'],
    accentAngle: 'High-throughput Go and Kafka settlement pipelines',
    stats: { matchedCount: 10, restitchedCount: 5, autoAppliedCount: 2, needsActionCount: 1, repliesCount: 1 },
  };
}

function makeJob(): PortalJob {
  return {
    id: 'job-stripe-1',
    title: 'Staff Infrastructure Engineer',
    company: 'Stripe',
    location: 'London, GB',
    countryCode: 'GB',
    workMode: 'hybrid',
    salaryLabel: '£140k–£175k',
    salaryMinUsd: 175000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '3h ago',
    matchedLoopId: 'loop-backend',
    matchScore: 91,
    matchReasons: ['Strong Go + Kafka overlap'],
    requiredSkills: ['Go', 'Kafka', 'Kubernetes', 'Terraform', 'COBOL'],
    descriptionSummary: 'Build reliable payment clearing infrastructure.',
    sourceUrl: 'https://boards.greenhouse.io/stripe/jobs/1',
    status: 'discovered',
  };
}

describe('parseOpenEndedIntent', () => {
  it('extracts roles, global locations via atlas, skills, visa, remote, and exclusions without false country hits', () => {
    const cv = makeCv();
    const intent = parseOpenEndedIntent(
      'Looking for AI Platform or Backend roles in London, Berlin, Singapore, or Europe. Remote preferred. Need visa sponsorship. Avoid crypto and gambling.',
      cv,
    );
    const parsed = OpenEndedIntentSchema.parse(intent);

    expect(parsed.parsedRoles.length).toBeGreaterThanOrEqual(2);
    expect(parsed.parsedLocations).toEqual(expect.arrayContaining(['London, GB', 'Berlin, DE', 'Singapore, SG', 'EUROPE_EEA']));
    expect(parsed.parsedLocations).not.toContain('IN');
    expect(parsed.parsedLocations).not.toContain('AI');
    expect(parsed.remotePreference).toBe('remote');
    expect(parsed.visaRequired).toBe(true);
    expect(parsed.excludedTerms).toEqual(expect.arrayContaining(['crypto', 'gambling']));
  });

  it('detects no-sponsorship phrasing as false', () => {
    const intent = parseOpenEndedIntent('Full-stack roles in San Francisco or Worldwide, no sponsorship needed.', makeCv());
    expect(intent.visaRequired).toBe(false);
    expect(intent.parsedLocations).toEqual(expect.arrayContaining(['San Francisco, US', 'WORLDWIDE_REMOTE']));
  });
});

describe('expandAdjacentJobProfiles', () => {
  it('returns 3 to 4 distinct suggested loops not duplicating activeLoops', () => {
    const cv = makeCv();
    const activeLoops = [makeBackendLoop()];
    const intent = parseOpenEndedIntent('Open to London or Singapore remote roles, need visa sponsorship', cv);

    const suggestions = expandAdjacentJobProfiles(cv, activeLoops, intent);
    expect(suggestions.length).toBeGreaterThanOrEqual(3);
    expect(suggestions.length).toBeLessThanOrEqual(4);

    const activeNames = new Set(activeLoops.map((l) => l.name.toLowerCase()));
    const seenIds = new Set<string>();
    for (const loop of suggestions) {
      const parsed = ProfileLoopSchema.parse(loop);
      expect(parsed.isSuggested).toBe(true);
      expect(parsed.isActive).toBe(false);
      expect(parsed.visaSponsorshipNeeded).toBe(true);
      expect(parsed.targetCountries).toEqual(expect.arrayContaining(['London, GB', 'Singapore, SG']));
      expect(activeNames.has(parsed.name.toLowerCase())).toBe(false);
      expect(seenIds.has(parsed.id)).toBe(false);
      seenIds.add(parsed.id);
      for (const skill of parsed.highlightedSkills) {
        expect(cv.skills).toContain(skill);
      }
    }
  });
});

describe('outreach-drafter', () => {
  it('detects matched skills and honest adjacent bridges for missing skills', () => {
    const bridges = detectSkillBridges(makeCv(), makeJob());
    expect(bridges.matched).toEqual(['Go', 'Kafka']);
    const k8s = bridges.missing.find((m) => m.skill === 'Kubernetes');
    const cobol = bridges.missing.find((m) => m.skill === 'COBOL');
    expect(k8s?.relatedOwnedSkill).toBe('Docker');
    expect(cobol?.relatedOwnedSkill).toBeNull();
  });

  it('drafts a 3-paragraph non-cliche cover letter and <= 75-word recruiter note', () => {
    const cv = makeCv();
    const loop = makeBackendLoop();
    const job = makeJob();
    const packet = restitchCvForJob(cv, loop, job);

    const draft = CoverNoteDraftSchema.parse(draftCoverAndRecruiterNote(cv, loop, job, packet));
    const paragraphs = draft.coverLetterBody.split(/\n\n+/).filter(Boolean);
    expect(paragraphs.length).toBeGreaterThanOrEqual(3);
    expect(draft.coverLetterBody.toLowerCase()).not.toMatch(/thrilled|world-class|rockstar|synergy|ninja/);
    const dmWords = draft.recruiterColdNote.trim().split(/\s+/).filter(Boolean);
    expect(dmWords.length).toBeLessThanOrEqual(75);
    expect(draft.groundedFactsUsed.length).toBeGreaterThan(0);
  });
});
