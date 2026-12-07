import { formatSalaryFloor } from '@ja/core/country';
import { scoreJobAgainstLoop } from '@ja/core/scoring';
import { restitchCvForJob } from '@ja/core/tailoring';
import type {
  ActionHoldReason,
  ApplicationStage,
  AppliedApplication,
  AutopilotActivityEvent,
  AutopilotWorkspaceState,
  BaseCvProfile,
  PortalJob,
  ProfileLoop,
} from '@ja/core/types';

export interface CycleBatchResult {
  nextState: AutopilotWorkspaceState;
  summary: { autoApplied: number; heldFor1Click: number };
}

export interface CustomJobImportInput {
  url: string;
  title: string;
  company: string;
  location: string;
  loopId: string;
  description: string;
}

function resolveHoldReason(
  job: PortalJob,
  loop: ProfileLoop,
  score: number,
  state: AutopilotWorkspaceState,
): ActionHoldReason | null {
  if (job.hasCaptchaOrLoginWall && state.settings.pauseOnCaptchaOrLogin) return 'captcha_or_login';
  if (!job.directAutoApplySupported) return 'portal_1click';
  if (loop.autopilotMode === 'copilot') return 'copilot_review';
  if (loop.autopilotMode === 'dream_review' && score >= loop.dreamThreshold) return 'dream_role_hold';
  if (state.settings.holdDreamRolesForReview && loop.autopilotMode !== 'full_autopilot' && score >= state.settings.dreamRoleThreshold) {
    return 'dream_role_hold';
  }
  return null;
}

const PREPARED_NOTE = 'Prepared tailored packet & screening answers — ready for 1-click submit.';

export function buildApplicationFromJob(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  via: AppliedApplication['appliedVia'],
  stage: ApplicationStage = 'needs_1click',
  holdReason?: ActionHoldReason,
  userConfirmedSubmit = false,
): AppliedApplication {
  const restitchedPacket = restitchCvForJob(baseCv, loop, job);
  const topBullet = restitchedPacket.bulletDiffs[0]?.restitchedBullet ?? baseCv.headline;
  const note = userConfirmedSubmit
    ? `Marked submitted after your confirmation via ${via.replaceAll('_', ' ')}.`
    : holdReason
      ? `Held cleanly (${holdReason.replaceAll('_', ' ')}) for 1-click sign-off.`
      : PREPARED_NOTE;
  return {
    id: `app-${job.id}-${Date.now().toString(36)}`,
    jobId: job.id, loopId: loop.id, loopName: loop.name,
    company: job.company, roleTitle: job.title, location: job.location,
    salaryLabel: job.salaryLabel, atsProvider: job.atsProvider, matchScore: job.matchScore,
    stage, ...(holdReason ? { holdReason } : {}), appliedVia: via,
    appliedAtLabel: 'Just now', latestNote: note, restitchedPacket,
    interviewPrepPoints: [`Lead with: ${topBullet}`, `Emphasize ${loop.accentAngle} for ${job.company}.`],
  };
}

function makeActivityEvent(
  job: PortalJob,
  loop: ProfileLoop,
  holdReason: ActionHoldReason | null,
  userConfirmedSubmit = false,
): AutopilotActivityEvent {
  const actionType =
    holdReason === 'captcha_or_login' || holdReason === 'portal_1click'
      ? 'paused_captcha'
      : holdReason ? 'held_dream_role' : userConfirmedSubmit ? 'auto_applied' : 'restitched';
  const summary = userConfirmedSubmit
    ? `Marked submitted to ${job.company} after your confirmation.`
    : holdReason
      ? `Paused (${holdReason.replaceAll('_', ' ')}) at ${job.matchScore}% match.`
      : PREPARED_NOTE;
  return {
    id: `evt-${job.id}-${Date.now().toString(36)}`,
    timestampLabel: 'Just now', loopId: loop.id, loopName: loop.name, jobId: job.id,
    company: job.company, roleTitle: job.title, actionType, summary,
  };
}

function updateLoopCounters(
  loops: ProfileLoop[],
  deltas: Map<string, { applied: number; held: number; restitched: number }>,
): ProfileLoop[] {
  return loops.map((loop) => {
    const d = deltas.get(loop.id);
    if (!d) return loop;
    return {
      ...loop,
      stats: {
        ...loop.stats,
        restitchedCount: loop.stats.restitchedCount + d.restitched,
        autoAppliedCount: loop.stats.autoAppliedCount + d.applied,
        needsActionCount: Math.max(0, loop.stats.needsActionCount + d.held),
      },
    };
  });
}

function processBatchJob(state: AutopilotWorkspaceState, job: PortalJob, loop: ProfileLoop) {
  const match = scoreJobAgainstLoop(state.baseCv, loop, job);
  const scoredJob: PortalJob = { ...job, matchScore: match.score, matchReasons: match.reasons };
  const holdReason = resolveHoldReason(scoredJob, loop, match.score, state);
  const status: PortalJob['status'] = 'needs_1click';
  const app = buildApplicationFromJob(state.baseCv, loop, scoredJob, 'autopilot_24_7', 'needs_1click', holdReason ?? undefined);
  const event = makeActivityEvent(scoredJob, loop, holdReason);
  const prepared = true;
  return { job: { ...scoredJob, status }, app, event, held: holdReason !== null, prepared };
}

export function executeAutopilotBatch(state: AutopilotWorkspaceState): CycleBatchResult {
  if (!state.settings.masterAutopilotEnabled) return { nextState: state, summary: { autoApplied: 0, heldFor1Click: 0 } };
  const activeLoops = new Map(state.loops.filter((l) => l.isActive).map((l) => [l.id, l]));
  const blocked = new Set(state.settings.blockedCompanies.map((c) => c.trim().toLowerCase()));
  const batch = state.jobs.filter((j) => j.status === 'discovered' && activeLoops.has(j.matchedLoopId) && !blocked.has(j.company.toLowerCase())).slice(0, 4);
  if (batch.length === 0) return { nextState: state, summary: { autoApplied: 0, heldFor1Click: 0 } };
  const results = batch.map((j) => processBatchJob(state, j, activeLoops.get(j.matchedLoopId)!));
  const jobMap = new Map(results.map((r) => [r.job.id, r.job]));
  const deltas = new Map<string, { applied: number; held: number; restitched: number }>();
  for (const r of results) {
    const prev = deltas.get(r.job.matchedLoopId) ?? { applied: 0, held: 0, restitched: 0 };
    const appliedBump = r.prepared && !r.held ? 1 : 0;
    deltas.set(r.job.matchedLoopId, {
      applied: prev.applied + appliedBump,
      held: prev.held + (r.held ? 1 : 0),
      restitched: prev.restitched + 1,
    });
  }
  const heldFor1Click = results.filter((r) => r.held).length;
  return {
    nextState: {
      ...state,
      jobs: state.jobs.map((j) => jobMap.get(j.id) ?? j),
      applications: [...results.map((r) => r.app), ...state.applications],
      activityFeed: [...results.map((r) => r.event), ...state.activityFeed].slice(0, 30),
      loops: updateLoopCounters(state.loops, deltas),
      settings: { ...state.settings, lastCycleAtLabel: 'Just now' },
    },
    summary: {
      autoApplied: results.filter((r) => r.prepared && !r.held).length,
      heldFor1Click,
    },
  };
}

export function applySingleJob(
  state: AutopilotWorkspaceState,
  jobId: string,
  via: '1click_approved' | 'browser_companion' = '1click_approved',
): AutopilotWorkspaceState {
  const job = state.jobs.find((item) => item.id === jobId);
  const loop = job ? (state.loops.find((item) => item.id === job.matchedLoopId) ?? state.loops[0]) : undefined;
  if (!job || !loop) return state;
  const compiled = buildApplicationFromJob(
    state.baseCv,
    loop,
    { ...job, status: 'applied' },
    via,
    'auto_applied',
    undefined,
    true,
  );
  const idx = state.applications.findIndex((app) => app.jobId === jobId);
  const applications = idx >= 0 ? state.applications.map((a, i) => (i === idx ? { ...compiled, id: a.id } : a)) : [compiled, ...state.applications];
  const deltas = new Map([[loop.id, { applied: 1, held: job.status === 'needs_1click' ? -1 : 0, restitched: idx >= 0 ? 0 : 1 }]]);
  return {
    ...state,
    jobs: state.jobs.map((item) => (item.id === jobId ? { ...item, status: 'applied' } : item)),
    applications,
    activityFeed: [makeActivityEvent(job, loop, null, true), ...state.activityFeed].slice(0, 30),
    loops: updateLoopCounters(state.loops, deltas),
  };
}

export function buildImportedPortalJob(state: AutopilotWorkspaceState, input: CustomJobImportInput): PortalJob {
  const loop = state.loops.find((item) => item.id === input.loopId) ?? state.loops[0]!;
  const descLower = `${input.title} ${input.description}`.toLowerCase();
  const extracted = state.baseCv.skills.filter((s) => descLower.includes(s.toLowerCase()));
  const isWorkday = input.url.includes('workday');
  const draft: PortalJob = {
    id: `job-custom-${Date.now().toString(36)}`,
    title: input.title.trim(), company: input.company.trim(), location: input.location.trim() || 'Remote',
    countryCode: input.location.toLowerCase().includes('uk') ? 'UK' : 'Remote',
    workMode: input.location.toLowerCase().includes('hybrid') ? 'hybrid' : 'remote',
    salaryLabel: formatSalaryFloor(loop.minSalaryUsd, loop.currency), salaryMinUsd: loop.minSalaryUsd,
    atsProvider: isWorkday ? 'Workday' : 'Greenhouse',
    directAutoApplySupported: !isWorkday, hasCaptchaOrLoginWall: isWorkday,
    visaFriendly: loop.visaSponsorshipNeeded, verifiedActive: true, postedAgo: 'Just now',
    matchedLoopId: loop.id, matchScore: 88, matchReasons: [],
    requiredSkills: extracted.length > 0 ? extracted.slice(0, 6) : loop.highlightedSkills.slice(0, 4),
    descriptionSummary: input.description.trim() || `Imported role at ${input.company}.`,
    sourceUrl: input.url.trim(), status: 'discovered',
  };
  const match = scoreJobAgainstLoop(state.baseCv, loop, draft);
  return { ...draft, matchScore: match.score, matchReasons: match.reasons };
}
