import { restitchCvForJob, verifyAccentAngle } from '@ja/core/tailoring';
import type {
  ActionHoldReason,
  ApplicationStage,
  AppliedApplication,
  AutopilotActivityEvent,
  AutopilotGlobalSettings,
  AutopilotWorkspaceState,
  BaseCvProfile,
  ProfileLoop,
} from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT } from '@ja/core/types';
import { SEED_PORTAL_JOBS } from './seed-jobs';
import { SEED_BASE_CV, SEED_LOOPS } from './seed-profile';

type AppSpecTuple = [
  id: string,
  jobId: string,
  stage: ApplicationStage,
  appliedVia: AppliedApplication['appliedVia'],
  appliedAtLabel: string,
  latestNote: string,
  interviewPrepPoints: string[],
  holdReason?: ActionHoldReason,
];

type EventTuple = [
  id: string,
  timestampLabel: string,
  loopId: string,
  loopName: string,
  jobId: string,
  company: string,
  roleTitle: string,
  actionType: AutopilotActivityEvent['actionType'],
  summary: string,
];

function buildSeedApplication(spec: AppSpecTuple): AppliedApplication {
  const [id, jobId, stage, appliedVia, appliedAtLabel, latestNote, interviewPrepPoints, holdReason] = spec;
  const job = SEED_PORTAL_JOBS.find((item) => item.id === jobId) ?? SEED_PORTAL_JOBS[0]!;
  const loop = SEED_LOOPS.find((item) => item.id === job.matchedLoopId) ?? SEED_LOOPS[0]!;
  return {
    id,
    jobId: job.id,
    loopId: loop.id,
    loopName: loop.name,
    company: job.company,
    roleTitle: job.title,
    location: job.location,
    salaryLabel: job.salaryLabel,
    atsProvider: job.atsProvider,
    matchScore: job.matchScore,
    stage,
    ...(holdReason ? { holdReason } : {}),
    appliedVia,
    appliedAtLabel,
    latestNote,
    restitchedPacket: restitchCvForJob(SEED_BASE_CV, loop, job),
    interviewPrepPoints,
  };
}

function buildSeedEvent(row: EventTuple): AutopilotActivityEvent {
  return {
    id: row[0],
    timestampLabel: row[1],
    loopId: row[2],
    loopName: row[3],
    jobId: row[4],
    company: row[5],
    roleTitle: row[6],
    actionType: row[7],
    summary: row[8],
  };
}

const SEED_APPLICATION_SPECS: AppSpecTuple[] = [
  [
    'app-stripe', 'job-stripe', 'needs_1click', '1click_approved', '11m ago',
    'Held at 96% dream-role threshold for your Guided Apply review.',
    ['Walk through PayFlow Kafka 42k events/sec settlement design.', 'Highlight 38% p99 tail-latency reduction in PostgreSQL.'],
    'dream_role_hold',
  ],
  [
    'app-linear', 'job-linear', 'auto_applied', 'autopilot_24_7', '2m ago',
    'Submitted after your confirmation — tailored Ashby packet saved.',
    ['Discuss TypeScript sync-engine throughput and Redis caching.', 'Detail canary rollouts cutting MTTR from 41m to 6m.'],
  ],
  [
    'app-vercel', 'job-vercel', 'interview', 'autopilot_24_7', '24m ago',
    'Engineering recruiter invited you to a 45-min AI architecture screen.',
    ['Present deterministic LLM eval harness catching 99.2% regressions.', 'Connect Next.js + Stripe Billing +22% conversion lift.'],
  ],
  [
    'app-raycast', 'job-raycast', 'screening', 'autopilot_24_7', '42m ago',
    'Application submitted; screening Q&A passed initial team review.',
    ['Show 1.8M daily inference gateway routing and latency savings.', 'Discuss keyboard-first Next.js and React craftsmanship.'],
  ],
  [
    'app-anthropic', 'job-anthropic', 'needs_1click', 'browser_companion', '1h ago',
    'Workday multi-step portal paused cleanly — ready for Guided Apply review.',
    ['Highlight Verve AI safety and grounding eval harness design.', 'Explain Kubernetes inference scaling at 31% lower token spend.'],
    'portal_1click',
  ],
  [
    'app-datadog', 'job-datadog', 'needs_1click', 'browser_companion', '35m ago',
    'Paused cleanly at external login gate — ready for Guided Apply review.',
    ['Share CloudScale 1,200+ node telemetry zero-drop architecture.', 'Discuss multi-region AWS failover and Terraform modules.'],
    'captcha_or_login',
  ],
];

const SEED_ACTIVITY_ROWS: EventTuple[] = [
  ['evt-1', '2m ago', 'loop-backend', 'Senior Backend Engineer', 'job-linear', 'Linear', 'Senior Backend Systems Engineer', 'auto_applied', 'Submitted to Linear after your confirmation.'],
  ['evt-2', '11m ago', 'loop-backend', 'Senior Backend Engineer', 'job-stripe', 'Stripe', 'Staff Infrastructure Engineer', 'held_dream_role', 'Held at 96% match (>=92% dream threshold) for your manual review.'],
  ['evt-3', '24m ago', 'loop-founding', 'Founding Full-Stack Engineer', 'job-vercel', 'Vercel', 'Senior AI Platform Engineer', 'reply_received', 'Recruiter invited you to a 45-min technical architecture screen.'],
  ['evt-4', '35m ago', 'loop-backend', 'Senior Backend Engineer', 'job-datadog', 'Datadog', 'Principal SRE & Telemetry Lead', 'paused_captcha', 'Paused cleanly at external login wall — ready for Guided Apply review.'],
  ['evt-5', '42m ago', 'loop-founding', 'Founding Full-Stack Engineer', 'job-raycast', 'Raycast', 'Founding Product Engineer', 'auto_applied', 'Submitted to Raycast after your confirmation; screening active.'],
  ['evt-6', '58m ago', 'loop-ai', 'AI Platform Engineer', 'job-cohere', 'Cohere', 'AI Evaluation & RAG Engineer', 'restitched', 'Re-stitched Base CV for RAG & LLM Evals (93% Loop match).'],
];

const SEED_SETTINGS: AutopilotGlobalSettings = {
  masterAutopilotEnabled: true,
  dailyApplicationCap: 15,
  dreamRoleThreshold: 92,
  holdDreamRolesForReview: true,
  pauseOnCaptchaOrLogin: true,
  preferVisaSponsors: true,
  blockedCompanies: ['LegacyCorp'],
  inboundTrackingEmail: 'alex.rivera.9f2a@track.jobsautopilot.co',
  onboardingCompleted: true,
  lastCycleAtLabel: '2m ago',
};

export const EMPTY_BASE_CV: BaseCvProfile = {
  fullName: '',
  headline: '',
  location: '',
  email: '',
  phone: '',
  linkedinUrl: '',
  githubUrl: '',
  summary: '',
  skills: [],
  education: '',
  languages: ['English'],
  experiences: [],
  sourceFileName: '',
  updatedAt: '',
};

function sanitizeLoopForBaseCv(loop: ProfileLoop, baseCv: BaseCvProfile | undefined): ProfileLoop {
  if (!baseCv) return loop;
  const owned = new Set(baseCv.skills.map((s) => s.trim().toLowerCase()).filter(Boolean));
  const highlightedSkills = owned.size > 0
    ? loop.highlightedSkills.filter((s) => owned.has(s.trim().toLowerCase()))
    : [];
  const accentAngle = loop.accentAngle && verifyAccentAngle(loop.accentAngle, baseCv) ? loop.accentAngle : '';
  return { ...loop, highlightedSkills, accentAngle };
}

export function createCleanWorkspaceState(
  baseCv?: BaseCvProfile,
  loops?: ProfileLoop[],
): AutopilotWorkspaceState {
  const configured = Boolean(baseCv?.fullName.trim() && (baseCv?.experiences.length ?? 0) > 0);
  const safeLoops = (loops ?? []).map((loop) => sanitizeLoopForBaseCv(loop, baseCv));
  return {
    baseCv: baseCv ?? EMPTY_BASE_CV,
    loops: safeLoops,
    jobs: [],
    applications: [],
    activityFeed: [],
    settings: {
      masterAutopilotEnabled: false,
      dailyApplicationCap: 15,
      dreamRoleThreshold: 92,
      holdDreamRolesForReview: true,
      pauseOnCaptchaOrLogin: true,
      preferVisaSponsors: true,
      blockedCompanies: [],
      inboundTrackingEmail: '',
      onboardingCompleted: configured,
      lastCycleAtLabel: 'Not run yet',
    },
    answerVault: DEFAULT_ANSWER_VAULT,
    schemaVersion: 2,
    workspaceKind: 'pilot',
  };
}

export function isWorkspaceConfigured(state: AutopilotWorkspaceState): boolean {
  return state.baseCv.fullName.trim().length > 0 && state.baseCv.experiences.length > 0;
}

export const INITIAL_AUTOPILOT_STATE: AutopilotWorkspaceState = {
  baseCv: SEED_BASE_CV,
  loops: SEED_LOOPS,
  jobs: SEED_PORTAL_JOBS,
  applications: SEED_APPLICATION_SPECS.map(buildSeedApplication),
  activityFeed: SEED_ACTIVITY_ROWS.map(buildSeedEvent),
  settings: SEED_SETTINGS,
  answerVault: DEFAULT_ANSWER_VAULT,
  schemaVersion: 2,
  workspaceKind: 'demo',
};
