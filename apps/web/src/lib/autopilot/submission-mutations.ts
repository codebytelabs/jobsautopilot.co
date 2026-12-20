import type {
  ApplicationStage,
  AppliedApplication,
  AutopilotActivityEvent,
  AutopilotWorkspaceState,
  PortalJob,
  ProfileLoop,
} from '@ja/core/types';
import {
  SELF_REPORTED_NOTE,
  UNDONE_SUBMISSION_NOTE,
  isConfirmedSelfReported,
} from './submission-state';

export interface SubmissionMutationResult {
  nextState: AutopilotWorkspaceState;
  application: AppliedApplication | null;
}

export interface ConfirmSubmissionResult extends SubmissionMutationResult {
  recorded: boolean;
}

export interface UndoSubmissionResult extends SubmissionMutationResult {
  undone: boolean;
}

export function makeLifecycleEvent(
  job: Pick<PortalJob, 'id' | 'company' | 'title' | 'matchScore'>,
  loop: Pick<ProfileLoop, 'id' | 'name'>,
  actionType: AutopilotActivityEvent['actionType'],
  summary: string,
): AutopilotActivityEvent {
  return {
    id: `evt-${job.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    timestampLabel: 'Just now',
    loopId: loop.id,
    loopName: loop.name,
    jobId: job.id,
    company: job.company,
    roleTitle: job.title,
    actionType,
    summary,
  };
}

export function syncLoopConfirmedCounts(
  loops: ProfileLoop[],
  applications: readonly AppliedApplication[],
  deltas?: Map<string, { held: number; restitched: number }>,
): ProfileLoop[] {
  const confirmedByLoop = new Map<string, number>();
  for (const app of applications) {
    if (isConfirmedSelfReported(app)) {
      confirmedByLoop.set(app.loopId, (confirmedByLoop.get(app.loopId) ?? 0) + 1);
    }
  }
  return loops.map((loop) => {
    const d = deltas?.get(loop.id);
    return {
      ...loop,
      stats: {
        ...loop.stats,
        restitchedCount: loop.stats.restitchedCount + (d?.restitched ?? 0),
        autoAppliedCount: confirmedByLoop.get(loop.id) ?? 0,
        needsActionCount: Math.max(0, loop.stats.needsActionCount + (d?.held ?? 0)),
      },
    };
  });
}

export function confirmExternalSubmission(
  state: AutopilotWorkspaceState,
  applicationId: string,
  options: { confirmed: boolean; confirmedAt?: string },
): ConfirmSubmissionResult {
  const existing = state.applications.find((app) => app.id === applicationId);
  if (!existing || options.confirmed !== true || isConfirmedSelfReported(existing)) {
    return { nextState: state, recorded: false, application: existing ?? null };
  }
  const confirmedAt = options.confirmedAt ?? new Date().toISOString();
  const frozenSnapshot = existing.frozenSnapshot ?? state.studioSnapshotsByJob?.[existing.jobId];
  const updated: AppliedApplication = {
    ...existing,
    stage: existing.stage === 'needs_1click' ? 'auto_applied' : existing.stage,
    submission: { kind: 'self_reported', confirmedAt },
    submissionUnverified: false,
    latestNote: SELF_REPORTED_NOTE,
    ...(frozenSnapshot ? { frozenSnapshot } : {}),
  };
  const nextApps = state.applications.map((app) => (app.id === applicationId ? updated : app));
  const loop = state.loops.find((item) => item.id === existing.loopId) ?? { id: existing.loopId, name: existing.loopName };
  const event = makeLifecycleEvent(
    { id: existing.jobId, company: existing.company, title: existing.roleTitle, matchScore: existing.matchScore },
    loop, 'submission_recorded', `Submitted by you to ${existing.company} (self-reported).`,
  );
  return {
    recorded: true,
    application: updated,
    nextState: {
      ...state,
      jobs: state.jobs.map((item) => (item.id === existing.jobId ? { ...item, status: 'applied' } : item)),
      applications: nextApps,
      activityFeed: [event, ...state.activityFeed].slice(0, 30),
      loops: syncLoopConfirmedCounts(state.loops, nextApps),
    },
  };
}

export function undoSubmissionRecord(
  state: AutopilotWorkspaceState,
  applicationId: string,
): UndoSubmissionResult {
  const existing = state.applications.find((app) => app.id === applicationId);
  if (!existing || !isConfirmedSelfReported(existing)) {
    return { nextState: state, undone: false, application: existing ?? null };
  }
  const revertToPrepared = existing.stage === 'auto_applied';
  const nextNote = existing.latestNote === SELF_REPORTED_NOTE ? UNDONE_SUBMISSION_NOTE : existing.latestNote;
  const updated: AppliedApplication = {
    ...existing,
    stage: revertToPrepared ? 'needs_1click' : existing.stage,
    submission: null,
    submissionUnverified: false,
    latestNote: nextNote,
  };
  const nextApps = state.applications.map((app) => (app.id === applicationId ? updated : app));
  const loop = state.loops.find((item) => item.id === existing.loopId) ?? { id: existing.loopId, name: existing.loopName };
  const event = makeLifecycleEvent(
    { id: existing.jobId, company: existing.company, title: existing.roleTitle, matchScore: existing.matchScore },
    loop,
    'submission_undone',
    `Submission record cleared for ${existing.company}.`,
  );
  return {
    undone: true,
    application: updated,
    nextState: {
      ...state,
      jobs: revertToPrepared
        ? state.jobs.map((item) => (item.id === existing.jobId ? { ...item, status: 'needs_1click' } : item))
        : state.jobs,
      applications: nextApps,
      activityFeed: [event, ...state.activityFeed].slice(0, 30),
      loops: syncLoopConfirmedCounts(state.loops, nextApps),
    },
  };
}

export const POST_SUBMISSION_STAGES: ReadonlySet<ApplicationStage> = new Set([
  'auto_applied',
  'screening',
  'interview',
  'offer',
]);

export function moveApplicationStageSafe(
  state: AutopilotWorkspaceState,
  applicationId: string,
  stage: ApplicationStage,
): AutopilotWorkspaceState {
  const existing = state.applications.find((app) => app.id === applicationId);
  if (!existing) return state;
  if (POST_SUBMISSION_STAGES.has(stage) && !isConfirmedSelfReported(existing)) return state;
  return {
    ...state,
    applications: state.applications.map((app) => (app.id === applicationId ? { ...app, stage } : app)),
  };
}
