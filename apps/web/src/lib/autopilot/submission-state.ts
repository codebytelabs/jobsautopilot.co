import type { AppliedApplication, AutopilotActivityEvent, PortalJob } from '@ja/core/types';

export type SubmissionStatus = 'packet_prepared' | 'self_reported' | 'unverified';

export const CONFIRM_SUBMISSION_QUESTION =
  'Did you submit this application on the employer’s site?';

export const CONFIRM_SUBMISSION_DISCLOSURE =
  'This records your own statement in JobsAutopilot. It does not contact the employer or verify receipt.';

export const PREPARED_APPLICATION_NOTE =
  'Packet prepared — review on the employer’s site before recording submission.';

export const SELF_REPORTED_NOTE =
  'Submitted by you on the employer’s site (self-reported).';

export const UNDONE_SUBMISSION_NOTE =
  'Submission record cleared — packet remains prepared.';

export function isConfirmedSelfReported(app: AppliedApplication): boolean {
  return (
    app.submission?.kind === 'self_reported' &&
    typeof app.submission.confirmedAt === 'string' &&
    app.submission.confirmedAt.trim().length > 0
  );
}

export function isUnverifiedSubmission(app: AppliedApplication): boolean {
  if (isConfirmedSelfReported(app)) return false;
  if (app.submissionUnverified === true) return true;
  return app.stage === 'auto_applied';
}

export function getSubmissionStatus(app: AppliedApplication): SubmissionStatus {
  if (isConfirmedSelfReported(app)) return 'self_reported';
  if (isUnverifiedSubmission(app)) return 'unverified';
  return 'packet_prepared';
}

export function getSubmissionLabel(app: AppliedApplication): string {
  const status = getSubmissionStatus(app);
  if (status === 'self_reported') return 'Submitted by you';
  if (status === 'unverified') return 'Submission unverified';
  return 'Packet prepared';
}

export function getApplicationStageDisplayLabel(app: AppliedApplication): string {
  if (app.stage === 'needs_1click') return 'Packet prepared';
  if (app.stage === 'auto_applied') return getSubmissionLabel(app);
  if (app.stage === 'screening') return 'Screening';
  if (app.stage === 'interview') return 'Interview';
  if (app.stage === 'offer') return 'Offer';
  return 'Archived';
}

export function getJobLifecycleLabel(
  job: PortalJob,
  applications: readonly AppliedApplication[],
): string {
  const app = applications.find((item) => item.jobId === job.id);
  if (app) return getSubmissionLabel(app);
  if (job.status === 'applied') return 'Submission unverified';
  if (job.status === 'needs_1click' || job.status === 'queued') return 'Packet prepared';
  return 'Not prepared';
}

export function countConfirmedSubmissions(applications: readonly AppliedApplication[]): number {
  return applications.filter(isConfirmedSelfReported).length;
}

export function countConfirmedSubmissionsForLoop(
  applications: readonly AppliedApplication[],
  loopId: string,
): number {
  return applications.filter((app) => app.loopId === loopId && isConfirmedSelfReported(app)).length;
}

export function countPreparedPackets(applications: readonly AppliedApplication[]): number {
  return applications.filter((app) => getSubmissionStatus(app) === 'packet_prepared').length;
}

export function countUnverifiedSubmissions(applications: readonly AppliedApplication[]): number {
  return applications.filter(isUnverifiedSubmission).length;
}

export function resolveActivityEventBadge(
  event: AutopilotActivityEvent,
  applications: readonly AppliedApplication[],
): { label: string; pillClass: string } {
  if (event.actionType === 'submission_recorded') {
    const matched = event.jobId ? applications.find((a) => a.jobId === event.jobId) : undefined;
    if (matched && !isConfirmedSelfReported(matched)) {
      return { label: 'Record Cleared', pillClass: 'bg-surface-subtle text-ink-secondary' };
    }
    return { label: 'Submitted by you', pillClass: 'bg-emerald-tint text-emerald' };
  }
  if (event.actionType === 'submission_undone') {
    return { label: 'Record Cleared', pillClass: 'bg-surface-subtle text-ink-secondary' };
  }
  if (event.actionType === 'packet_prepared' || event.actionType === 'restitched') {
    return { label: 'Packet Prepared', pillClass: 'bg-cobalt-tint text-cobalt' };
  }
  if (event.actionType === 'auto_applied') {
    const matched = event.jobId ? applications.find((a) => a.jobId === event.jobId) : undefined;
    if (matched && isConfirmedSelfReported(matched)) {
      return { label: 'Submitted by you', pillClass: 'bg-emerald-tint text-emerald' };
    }
    return { label: 'Submission unverified', pillClass: 'bg-amber-tint text-amber' };
  }
  if (event.actionType === 'held_dream_role') {
    return { label: 'Dream Hold', pillClass: 'bg-amber-tint text-amber' };
  }
  if (event.actionType === 'paused_captcha') {
    return { label: 'Portal Pause', pillClass: 'bg-amber-tint text-amber' };
  }
  if (event.actionType === 'reply_received') {
    return { label: 'Reply Received', pillClass: 'bg-cobalt-tint text-cobalt' };
  }
  return { label: 'Matched', pillClass: 'bg-surface-subtle text-ink-secondary' };
}
