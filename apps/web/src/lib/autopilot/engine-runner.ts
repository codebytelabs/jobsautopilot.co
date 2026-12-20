import { scoreJobAgainstLoop } from '@ja/core/scoring';
import { restitchCvForJob } from '@ja/core/tailoring';
import type {
  ActionHoldReason,
  AnswerVault,
  ApplicationStage,
  AppliedApplication,
  AutopilotActivityEvent,
  AutopilotWorkspaceState,
  BaseCvProfile,
  PortalJob,
  ProfileLoop,
} from '@ja/core/types';
import { makeLifecycleEvent, syncLoopConfirmedCounts } from './submission-mutations';
import { PREPARED_APPLICATION_NOTE } from './submission-state';

export {
  buildImportedPortalJob,
  extractRequiredSkillsFromJd,
  findDuplicatePortalJob,
  type CustomJobImportInput,
} from './job-import';

export {
  confirmExternalSubmission,
  moveApplicationStageSafe,
  undoSubmissionRecord,
  type ConfirmSubmissionResult,
  type SubmissionMutationResult,
  type UndoSubmissionResult,
} from './submission-mutations';

export interface CycleBatchResult {
  nextState: AutopilotWorkspaceState;
  summary: { autoApplied: number; prepared: number; heldFor1Click: number };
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
  if (
    state.settings.holdDreamRolesForReview &&
    loop.autopilotMode !== 'full_autopilot' &&
    score >= state.settings.dreamRoleThreshold
  ) {
    return 'dream_role_hold';
  }
  return null;
}

export function buildApplicationFromJob(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  via: AppliedApplication['appliedVia'],
  stage: ApplicationStage = 'needs_1click',
  holdReason?: ActionHoldReason,
  vault?: AnswerVault,
): AppliedApplication {
  const safeStage: ApplicationStage = stage === 'auto_applied' ? 'needs_1click' : stage;
  const restitchedPacket = restitchCvForJob(baseCv, loop, job, vault ? { vault } : undefined);
  const topBullet = restitchedPacket.bulletDiffs[0]?.restitchedBullet ?? baseCv.headline;
  const note = holdReason
    ? `Held cleanly (${holdReason.replaceAll('_', ' ')}) for review.`
    : PREPARED_APPLICATION_NOTE;
  return {
    id: `app-${job.id}-${Date.now().toString(36)}`,
    jobId: job.id, loopId: loop.id, loopName: loop.name,
    company: job.company, roleTitle: job.title, location: job.location,
    salaryLabel: job.salaryLabel, atsProvider: job.atsProvider, matchScore: job.matchScore,
    stage: safeStage, ...(holdReason ? { holdReason } : {}), appliedVia: via,
    appliedAtLabel: 'Just now', latestNote: note, restitchedPacket,
    submission: null,
    interviewPrepPoints: [
      `Lead with: ${topBullet}`,
      loop.accentAngle.trim()
        ? `Emphasize ${loop.accentAngle.trim()} for ${job.company}.`
        : `Highlight your verified ${loop.name} outcomes for ${job.company}.`,
    ],
  };
}

function makePreparedActivityEvent(
  job: PortalJob,
  loop: ProfileLoop,
  holdReason: ActionHoldReason | null,
): AutopilotActivityEvent {
  const actionType: AutopilotActivityEvent['actionType'] =
    holdReason === 'captcha_or_login' || holdReason === 'portal_1click'
      ? 'paused_captcha'
      : holdReason ? 'held_dream_role' : 'packet_prepared';
  const summary = holdReason
    ? `Paused (${holdReason.replaceAll('_', ' ')}) at ${job.matchScore}% match.`
    : PREPARED_APPLICATION_NOTE;
  return makeLifecycleEvent(job, loop, actionType, summary);
}

function processBatchJob(state: AutopilotWorkspaceState, job: PortalJob, loop: ProfileLoop) {
  const match = scoreJobAgainstLoop(state.baseCv, loop, job);
  const scoredJob: PortalJob = { ...job, matchScore: match.score, matchReasons: match.reasons };
  const holdReason = resolveHoldReason(scoredJob, loop, match.score, state);
  const app = buildApplicationFromJob(state.baseCv, loop, scoredJob, 'autopilot_24_7', 'needs_1click', holdReason ?? undefined, state.answerVault);
  const event = makePreparedActivityEvent(scoredJob, loop, holdReason);
  return { job: { ...scoredJob, status: 'needs_1click' as const }, app, event, held: holdReason !== null };
}

export function executeAutopilotBatch(state: AutopilotWorkspaceState): CycleBatchResult {
  if (!state.settings.masterAutopilotEnabled) {
    return { nextState: state, summary: { autoApplied: 0, prepared: 0, heldFor1Click: 0 } };
  }
  const activeLoops = new Map(state.loops.filter((l) => l.isActive).map((l) => [l.id, l]));
  const blocked = new Set(state.settings.blockedCompanies.map((c) => c.trim().toLowerCase()));
  const existingJobIds = new Set(state.applications.map((a) => a.jobId));
  const batch = state.jobs
    .filter((j) => j.status === 'discovered' && !existingJobIds.has(j.id) && activeLoops.has(j.matchedLoopId) && !blocked.has(j.company.toLowerCase()))
    .slice(0, 4);
  if (batch.length === 0) {
    return { nextState: state, summary: { autoApplied: 0, prepared: 0, heldFor1Click: 0 } };
  }
  const results = batch.map((j) => processBatchJob(state, j, activeLoops.get(j.matchedLoopId)!));
  const jobMap = new Map(results.map((r) => [r.job.id, r.job]));
  const deltas = new Map<string, { held: number; restitched: number }>();
  for (const r of results) {
    const prev = deltas.get(r.job.matchedLoopId) ?? { held: 0, restitched: 0 };
    deltas.set(r.job.matchedLoopId, { held: prev.held + (r.held ? 1 : 0), restitched: prev.restitched + 1 });
  }
  const nextApps = [...results.map((r) => r.app), ...state.applications];
  return {
    nextState: {
      ...state,
      jobs: state.jobs.map((j) => jobMap.get(j.id) ?? j),
      applications: nextApps,
      activityFeed: [...results.map((r) => r.event), ...state.activityFeed].slice(0, 30),
      loops: syncLoopConfirmedCounts(state.loops, nextApps, deltas),
      settings: { ...state.settings, lastCycleAtLabel: 'Just now' },
    },
    summary: { autoApplied: 0, prepared: results.filter((r) => !r.held).length, heldFor1Click: results.filter((r) => r.held).length },
  };
}

export function prepareApplicationPacket(
  state: AutopilotWorkspaceState,
  jobId: string,
  via: '1click_approved' | 'browser_companion' = '1click_approved',
): { nextState: AutopilotWorkspaceState; application: AppliedApplication | null; created: boolean } {
  const existing = state.applications.find((app) => app.jobId === jobId);
  if (existing) {
    return { nextState: state, application: existing, created: false };
  }
  const job = state.jobs.find((item) => item.id === jobId);
  const loop = job ? (state.loops.find((item) => item.id === job.matchedLoopId) ?? state.loops[0]) : undefined;
  if (!job || !loop) return { nextState: state, application: null, created: false };
  const built = buildApplicationFromJob(state.baseCv, loop, { ...job, status: 'needs_1click' }, via, 'needs_1click', undefined, state.answerVault);
  const frozenSnapshot = state.studioSnapshotsByJob?.[jobId];
  const application: AppliedApplication = frozenSnapshot ? { ...built, frozenSnapshot } : built;
  const nextApps = [application, ...state.applications];
  const deltas = new Map([[loop.id, { held: 1, restitched: 1 }]]);
  return {
    created: true,
    application,
    nextState: {
      ...state,
      jobs: state.jobs.map((item) => (item.id === jobId ? { ...item, status: 'needs_1click' } : item)),
      applications: nextApps,
      activityFeed: [makePreparedActivityEvent(job, loop, null), ...state.activityFeed].slice(0, 30),
      loops: syncLoopConfirmedCounts(state.loops, nextApps, deltas),
    },
  };
}

export function applySingleJob(
  state: AutopilotWorkspaceState,
  jobId: string,
  via: '1click_approved' | 'browser_companion' = '1click_approved',
): AutopilotWorkspaceState {
  return prepareApplicationPacket(state, jobId, via).nextState;
}
