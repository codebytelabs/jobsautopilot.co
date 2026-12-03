import { describe, expect, it } from 'vitest';
import {
  AutopilotWorkspaceStateSchema,
  ProfileLoopSchema,
  type AppliedApplication,
  type AutopilotGlobalSettings,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type PortalJob,
  type ProfileLoop,
  type RestitchedCvPacket,
} from '../src/types/index';

function buildSampleLoop(overrides: Partial<ProfileLoop> = {}): ProfileLoop {
  return {
    id: 'loop_staff_be',
    name: 'Staff Backend Loop',
    roleTitles: ['Staff Backend Engineer', 'Principal Platform Engineer'],
    targetCountries: ['SG', 'DE', 'UK'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 160000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 92,
    dailyLimit: 12,
    visaSponsorshipNeeded: true,
    isActive: true,
    highlightedSkills: ['TypeScript', 'PostgreSQL', 'Distributed Systems'],
    accentAngle: 'High-throughput workflow architecture',
    stats: {
      matchedCount: 14,
      restitchedCount: 9,
      autoAppliedCount: 6,
      needsActionCount: 2,
      repliesCount: 1,
    },
    ...overrides,
  };
}

function buildSampleBaseCv(): BaseCvProfile {
  return {
    fullName: 'Amina Al-Mansoor',
    headline: 'Staff Distributed Systems Engineer',
    location: 'Singapore',
    summary: 'Built resilient PostgreSQL and TypeScript workflow platforms at scale.',
    skills: ['TypeScript', 'PostgreSQL', 'Go'],
    education: 'B.Eng Computer Engineering, NUS',
    languages: ['English', 'Arabic'],
    experiences: [
      {
        id: 'exp_1',
        roleTitle: 'Senior Platform Engineer',
        company: 'Meridian Pay',
        period: '2022 - Present',
        location: 'Singapore',
        bullets: ['Reduced PostgreSQL p99 checkout latency by 34% via partial indexes.'],
      },
    ],
    sourceFileName: 'amina-base-cv.pdf',
    updatedAt: '2026-12-03T10:00:00Z',
  };
}

function buildSampleJob(loopId: string): PortalJob {
  return {
    id: 'job_1',
    title: 'Staff Backend Engineer',
    company: 'Northstar Labs',
    location: 'Singapore (Hybrid)',
    countryCode: 'SG',
    workMode: 'hybrid',
    salaryLabel: '$175k - $210k',
    salaryMinUsd: 175000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: true,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '2h ago',
    matchedLoopId: loopId,
    matchScore: 94,
    matchReasons: ['PostgreSQL p99 optimization', 'Hybrid Singapore fit'],
    requiredSkills: ['TypeScript', 'PostgreSQL'],
    descriptionSummary: 'Lead distributed payment workflow infrastructure.',
    sourceUrl: 'https://boards.greenhouse.io/northstar/jobs/1',
    status: 'needs_1click',
  };
}

function buildSamplePacket(): RestitchedCvPacket {
  return {
    tailoredHeadline: 'Staff Backend Engineer | PostgreSQL & TypeScript Workflows',
    tailoredSummary: 'Systems engineer focused on low-latency PostgreSQL pipelines.',
    reorderedSkills: ['PostgreSQL', 'TypeScript', 'Go'],
    bulletDiffs: [
      {
        id: 'diff_1',
        experienceLabel: 'Meridian Pay · Senior Platform Engineer',
        originalBullet: 'Reduced PostgreSQL p99 checkout latency by 34% via partial indexes.',
        restitchedBullet: 'Cut PostgreSQL p99 workflow latency by 34% across checkout queues.',
        matchedKeywords: ['PostgreSQL', 'latency'],
        groundedFactLabel: 'Base CV · Meridian Pay #1',
      },
    ],
    screeningQa: [
      {
        id: 'qa_1',
        question: 'Will you require Employment Pass sponsorship?',
        answer: 'Yes, Employment Pass sponsorship requested.',
        needsHumanInput: false,
      },
    ],
    atsCompatibilityScore: 96,
  };
}

function buildSampleApplication(loop: ProfileLoop): AppliedApplication {
  return {
    id: 'app_1',
    jobId: 'job_1',
    loopId: loop.id,
    loopName: loop.name,
    company: 'Northstar Labs',
    roleTitle: 'Staff Backend Engineer',
    location: 'Singapore (Hybrid)',
    salaryLabel: '$175k - $210k',
    atsProvider: 'Greenhouse',
    matchScore: 94,
    stage: 'needs_1click',
    holdReason: 'dream_role_hold',
    appliedVia: '1click_approved',
    appliedAtLabel: 'Just now',
    latestNote: 'Held above 92% match threshold for final review.',
    restitchedPacket: buildSamplePacket(),
    interviewPrepPoints: ['Walk through the 34% p99 index redesign under peak load.'],
  };
}

function buildSampleSettings(): AutopilotGlobalSettings {
  return {
    masterAutopilotEnabled: true,
    dailyApplicationCap: 15,
    dreamRoleThreshold: 92,
    holdDreamRolesForReview: true,
    pauseOnCaptchaOrLogin: true,
    preferVisaSponsors: true,
    blockedCompanies: ['Acme Recruiting'],
    inboundTrackingEmail: 'track-amina@track.jobsautopilot.co',
    onboardingCompleted: true,
    lastCycleAtLabel: '2m ago',
  };
}

function buildSampleWorkspace(): AutopilotWorkspaceState {
  const loop = buildSampleLoop();
  return {
    baseCv: buildSampleBaseCv(),
    loops: [loop],
    jobs: [buildSampleJob(loop.id)],
    applications: [buildSampleApplication(loop)],
    activityFeed: [
      {
        id: 'evt_1',
        timestampLabel: '2m ago',
        loopId: loop.id,
        loopName: loop.name,
        jobId: 'job_1',
        company: 'Northstar Labs',
        roleTitle: 'Staff Backend Engineer',
        actionType: 'held_dream_role',
        summary: 'Held at 94% match score for 1-click approval.',
      },
    ],
    settings: buildSampleSettings(),
  };
}

describe('@ja/core autopilot Zod contracts', () => {
  it('validates happy-path AutopilotWorkspaceStateSchema.parse', () => {
    const parsed = AutopilotWorkspaceStateSchema.parse(buildSampleWorkspace());
    expect(parsed.loops).toHaveLength(1);
    expect(parsed.applications[0]?.holdReason).toBe('dream_role_hold');
    expect(parsed.settings.dailyApplicationCap).toBe(15);
  });

  it('rejects dreamThreshold below 75 or above 99', () => {
    const tooLow = ProfileLoopSchema.safeParse(buildSampleLoop({ dreamThreshold: 74 }));
    const tooHigh = ProfileLoopSchema.safeParse(buildSampleLoop({ dreamThreshold: 100 }));
    expect(tooLow.success).toBe(false);
    expect(tooHigh.success).toBe(false);
  });

  it('rejects dailyLimit above 30 or below 1', () => {
    const tooHigh = ProfileLoopSchema.safeParse(buildSampleLoop({ dailyLimit: 31 }));
    const tooLow = ProfileLoopSchema.safeParse(buildSampleLoop({ dailyLimit: 0 }));
    expect(tooHigh.success).toBe(false);
    expect(tooLow.success).toBe(false);
  });
});
