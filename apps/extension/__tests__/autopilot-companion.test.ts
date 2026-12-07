// @vitest-environment jsdom
import { DEFAULT_ANSWER_VAULT, type PortalJob, type ProfileLoop, type RestitchedCvPacket } from '@ja/core/types';
import { describe, expect, it } from 'vitest';
import {
  classifyCompanionStatus,
  parseStagedPacketFromMessage,
  prepareQuickFillPlan,
  type CompanionCandidateBasics,
  type CompanionPageSignals,
} from '../lib/autopilot-companion';
import { PACKET_BRIDGE_SOURCE, PACKET_BRIDGE_TYPE } from '../lib/packet-bridge';
import {
  buildCompanionBannerState,
  renderCompanionHudBanner,
} from '../ui/autopilot-hud-banner';

function makeLoop(overrides: Partial<ProfileLoop> = {}): ProfileLoop {
  return {
    id: 'loop-backend',
    name: 'Senior Backend Engineer',
    roleTitles: ['Senior Backend Engineer', 'Staff Infrastructure Engineer'],
    targetCountries: ['US', 'Remote'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 160000,
    currency: 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'dream_review',
    dreamThreshold: 92,
    dailyLimit: 12,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Go', 'Kubernetes', 'Kafka'],
    accentAngle: 'High-throughput distributed systems',
    stats: {
      matchedCount: 14,
      restitchedCount: 11,
      autoAppliedCount: 6,
      needsActionCount: 2,
      repliesCount: 2,
    },
    ...overrides,
  };
}

function makePacket(atsCompatibilityScore = 88): RestitchedCvPacket {
  return {
    tailoredHeadline: 'Senior Backend Engineer · Go, Kubernetes & Distributed Systems',
    tailoredSummary: '7+ years scaling Go payment pipelines and Kubernetes clusters with 99.99% uptime.',
    reorderedSkills: ['Go', 'Kubernetes', 'Kafka', 'PostgreSQL'],
    bulletDiffs: [
      {
        id: 'b-1',
        experienceLabel: 'Principal Backend @ FinScale',
        originalBullet: 'Built payment ingestion services.',
        restitchedBullet: 'Architected Go and Kafka payment ingestion pipelines handling 45k req/s.',
        matchedKeywords: ['Go', 'Kafka'],
        groundedFactLabel: 'Grounded in Base CV · FinScale',
      },
    ],
    screeningQa: [
      {
        id: 'qa-1',
        question: 'Why are you interested in this backend role?',
        answer: 'My 7 years scaling Go and Kubernetes pipelines align directly with your reliability goals.',
        needsHumanInput: false,
      },
      {
        id: 'qa-2',
        question: 'Do you require visa sponsorship?',
        answer: 'No, I am authorized to work without employer sponsorship.',
        needsHumanInput: false,
      },
    ],
    atsCompatibilityScore,
  };
}

const basics: CompanionCandidateBasics = {
  fullName: 'Alex Rivera',
  email: 'alex@example.com',
  phone: '+1 415 555 0199',
};

const ORIGIN = 'https://studio.jobsautopilot.test';

function makePortalJob(): PortalJob {
  return {
    id: 'job-gh-1',
    title: 'Senior Backend Engineer',
    company: 'Acme',
    location: 'Remote, US',
    countryCode: 'US',
    workMode: 'remote',
    salaryLabel: '$160k–$190k',
    salaryMinUsd: 160000,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: false,
    hasCaptchaOrLoginWall: false,
    visaFriendly: true,
    verifiedActive: true,
    postedAgo: '2d ago',
    matchedLoopId: 'loop-backend',
    matchScore: 88,
    matchReasons: ['Go overlap'],
    requiredSkills: ['Go', 'Kubernetes'],
    descriptionSummary: 'Payments platform role.',
    sourceUrl: 'https://boards.greenhouse.io/acme/jobs/1',
    status: 'needs_1click',
  };
}

describe('autopilot companion', () => {
  it('pauses cleanly when CAPTCHA or login wall is detected', () => {
    const loop = makeLoop();
    const packet = makePacket(89);
    const signals: CompanionPageSignals = {
      pageUrl: 'https://boards.greenhouse.io/linear/jobs/42',
      hasCaptcha: true,
      hasLoginWall: false,
      matchScore: 89,
      fields: [
        { key: '#full_name', snapshot: { id: 'full_name', labelText: 'Full Name' }, kind: 'contact' },
      ],
    };

    const plan = prepareQuickFillPlan(signals, loop, packet, basics);
    expect(plan.status).toBe('pause_captcha_or_login');
    expect(plan.fieldValues).toEqual({});

    const banner = buildCompanionBannerState(plan);
    expect(banner.headline).toBe(
      'Paused cleanly — please complete CAPTCHA/review and click Submit yourself',
    );
  });

  it('pauses cleanly when visible EEO or attestation fields are present', () => {
    const loop = makeLoop({ autopilotMode: 'full_autopilot' });
    const packet = makePacket(85);
    const signals: CompanionPageSignals = {
      pageUrl: 'https://jobs.lever.co/acme/123',
      hasCaptcha: false,
      hasLoginWall: false,
      matchScore: 85,
      fields: [
        { key: '#full_name', snapshot: { id: 'full_name', labelText: 'Full Name' }, kind: 'contact' },
        {
          key: '#eeo_veteran',
          snapshot: { id: 'eeo_veteran', labelText: 'Veteran status (EEO voluntary self-id)' },
        },
      ],
    };

    const plan = prepareQuickFillPlan(signals, loop, packet, basics);
    expect(plan.status).toBe('pause_eeo_attestation');
    expect(plan.skippedSensitiveKeys).toEqual(['#eeo_veteran']);
    expect(plan.fieldValues['#full_name']).toBe('Alex Rivera');
    expect(plan.fieldValues['#eeo_veteran']).toBeUndefined();
  });

  it('holds >= 92% dream roles for explicit user confirmation', () => {
    const loop = makeLoop({ autopilotMode: 'dream_review', dreamThreshold: 92 });
    const packet = makePacket(96);
    const signals: CompanionPageSignals = {
      pageUrl: 'https://boards.greenhouse.io/stripe/jobs/9001',
      hasCaptcha: false,
      hasLoginWall: false,
      matchScore: 96,
      fields: [
        { key: '#headline', snapshot: { id: 'headline', labelText: 'Headline' }, kind: 'headline' },
      ],
    };

    const plan = prepareQuickFillPlan(signals, loop, packet, basics);
    expect(plan.status).toBe('dream_role_confirm');
    expect(plan.matchScore).toBe(96);
    expect(plan.fieldValues['#headline']).toBe(packet.tailoredHeadline);

    expect(classifyCompanionStatus(signals, makeLoop({ autopilotMode: 'copilot' }), packet, false)).toBe(
      'dream_role_confirm',
    );
  });

  it('prepares safe Greenhouse/Lever quick-fill fields and skips hidden honeypots', () => {
    const loop = makeLoop({ autopilotMode: 'dream_review', dreamThreshold: 92 });
    const packet = makePacket(88);
    const signals: CompanionPageSignals = {
      pageUrl: 'https://jobs.lever.co/raycast/backend-eng',
      hasCaptcha: false,
      hasLoginWall: false,
      matchScore: 88,
      fields: [
        { key: '#name', snapshot: { id: 'name', labelText: 'Full Name' }, kind: 'contact' },
        { key: '#email', snapshot: { id: 'email', labelText: 'Email' }, kind: 'contact' },
        { key: '#summary', snapshot: { id: 'summary', labelText: 'Cover Note' }, kind: 'summary' },
        { key: '#skills', snapshot: { id: 'skills', labelText: 'Top Skills' }, kind: 'skills' },
        {
          key: '#why_role',
          snapshot: { id: 'why_role', labelText: 'Why are you interested in this backend role?' },
          kind: 'screening_qa',
          questionText: 'Why are you interested in this backend role?',
        },
        {
          key: '#trap_eeo',
          snapshot: { id: 'trap_eeo', labelText: 'Gender', display: 'none' },
        },
        {
          key: '#trap_offscreen',
          snapshot: { id: 'trap_offscreen', labelText: 'Website', rectLeft: -2500 },
        },
      ],
    };

    const plan = prepareQuickFillPlan(signals, loop, packet, basics);
    expect(plan.status).toBe('ready_quick_fill');
    expect(plan.adapterId).toBe('lever');
    expect(plan.skippedHoneypotKeys).toEqual(['#trap_eeo', '#trap_offscreen']);
    expect(plan.skippedSensitiveKeys).toEqual([]);
    expect(plan.screeningDraftCount).toBe(1);
    expect(plan.fieldValues).toEqual({
      '#name': 'Alex Rivera',
      '#email': 'alex@example.com',
      '#summary': packet.tailoredSummary,
      '#skills': 'Go, Kubernetes, Kafka, PostgreSQL',
      '#why_role': packet.screeningQa[0]?.answer,
    });

    const bannerEl = renderCompanionHudBanner(document, plan);
    expect(bannerEl.getAttribute('role')).toBe('status');
    expect(bannerEl.getAttribute('data-companion-status')).toBe('ready_quick_fill');
    expect(bannerEl.textContent).toContain('Active Role Loop · Ready to Quick-Fill');
    expect(bannerEl.textContent).not.toMatch(/Truth Ledger|Human Submit Gate|8 Country Packs|Fabrication Gate|CEFR/i);
  });

  it('validates JA_STAGE_APPLICATION_PACKET and maps AnswerVault links onto labeled fields', () => {
    const loop = makeLoop({ autopilotMode: 'full_autopilot' });
    const packet = makePacket(90);
    const vault = {
      ...DEFAULT_ANSWER_VAULT,
      linkedinUrl: 'https://linkedin.com/in/alex-rivera',
      githubUrl: 'https://github.com/alexrivera',
      portfolioUrl: 'https://alex.dev',
      noticePeriodLabel: '2 weeks notice',
      workAuthorizationSummary: 'Authorized to work in the US without sponsorship.',
      compensationExpectation: '$185,000 base',
    };
    const event = new MessageEvent('message', {
      origin: ORIGIN,
      data: {
        source: PACKET_BRIDGE_SOURCE,
        type: PACKET_BRIDGE_TYPE,
        payload: { job: makePortalJob(), packet, answerVault: vault },
      },
    });

    expect(parseStagedPacketFromMessage(event, 'https://evil.test')).toBeNull();
    const staged = parseStagedPacketFromMessage(event, ORIGIN);
    expect(staged?.answerVault.linkedinUrl).toBe(vault.linkedinUrl);

    const signals: CompanionPageSignals = {
      pageUrl: 'https://boards.greenhouse.io/acme/jobs/1',
      hasCaptcha: false,
      hasLoginWall: false,
      matchScore: 90,
      fields: [
        { key: '#linkedin', snapshot: { id: 'linkedin', labelText: 'LinkedIn profile' } },
        { key: '#github', snapshot: { id: 'github', labelText: 'GitHub URL' } },
        { key: '#notice', snapshot: { id: 'notice', labelText: 'Notice period' } },
        { key: '#work_auth', snapshot: { id: 'work_auth', labelText: 'Work authorization' } },
        { key: '#salary', snapshot: { id: 'salary', labelText: 'Salary expectation' } },
      ],
    };

    const plan = prepareQuickFillPlan(signals, loop, packet, basics, staged ?? undefined);
    expect(plan.status).toBe('ready_quick_fill');
    expect(plan.fieldValues).toEqual({
      '#linkedin': vault.linkedinUrl,
      '#github': vault.githubUrl,
      '#notice': vault.noticePeriodLabel,
      '#work_auth': vault.workAuthorizationSummary,
      '#salary': vault.compensationExpectation,
    });
  });
});
