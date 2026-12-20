import { getPlan, type PlanId } from './plans';

const DAY_MS = 24 * 60 * 60 * 1000;

export type QuotaTransitionCode =
  | 'ROLE_PROFILE_LIMIT_EXCEEDED'
  | 'ACTIVE_LOOP_LIMIT_EXCEEDED'
  | 'AUTOPILOT_TRIAL_EXPIRED';

export interface QuotaLoopState {
  readonly id: string;
  readonly isActive: boolean;
}

export interface QuotaWorkspaceProjection {
  readonly loops: readonly QuotaLoopState[];
  readonly masterAutopilotEnabled: boolean;
}

export interface QuotaCheckSnapshot {
  readonly planId: PlanId;
  readonly roleProfilesLimit: number;
  readonly activeLoopsLimit: number;
  readonly trialStartedAt: string | null;
  readonly trialEndsAt: string | null;
}

export type QuotaTransitionResult =
  | { readonly allowed: true }
  | {
      readonly allowed: false;
      readonly code: QuotaTransitionCode;
      readonly used: number;
      readonly limit: number;
      readonly message: string;
    };

export interface WorkspaceQuotaTransitionInput {
  readonly before: QuotaWorkspaceProjection;
  readonly after: QuotaWorkspaceProjection;
  readonly snapshot: QuotaCheckSnapshot;
  readonly now?: Date;
}

function checkProfileCap(
  before: QuotaWorkspaceProjection,
  after: QuotaWorkspaceProjection,
  limit: number,
): QuotaTransitionResult | null {
  const beforeIds = new Set(before.loops.map((loop) => loop.id));
  const hasNewProfile = after.loops.some((loop) => !beforeIds.has(loop.id));
  const isAdding = after.loops.length > before.loops.length || hasNewProfile;
  if (after.loops.length > limit && isAdding) {
    return {
      allowed: false,
      code: 'ROLE_PROFILE_LIMIT_EXCEEDED',
      used: after.loops.length,
      limit,
      message: `Your plan allows up to ${limit} saved Role Profiles. Edit or remove an existing profile before adding another.`,
    };
  }
  return null;
}

function checkActiveLoopCap(
  before: QuotaWorkspaceProjection,
  after: QuotaWorkspaceProjection,
  limit: number,
): QuotaTransitionResult | null {
  const beforeActive = before.loops.filter((loop) => loop.isActive);
  const afterActive = after.loops.filter((loop) => loop.isActive);
  const beforeActiveIds = new Set(beforeActive.map((loop) => loop.id));
  const hasNewActive = afterActive.some((loop) => !beforeActiveIds.has(loop.id));
  const enablingMaster = after.masterAutopilotEnabled && !before.masterAutopilotEnabled;
  const isWidening = afterActive.length > beforeActive.length || hasNewActive || enablingMaster;

  if (afterActive.length > limit && isWidening) {
    return {
      allowed: false,
      code: 'ACTIVE_LOOP_LIMIT_EXCEEDED',
      used: afterActive.length,
      limit,
      message: `Your plan allows ${limit} active prep loop at a time. Select which loop stays active before turning on or adding another.`,
    };
  }
  return null;
}

function resolveTrialEndMs(snapshot: QuotaCheckSnapshot, trialDays: number): number | null {
  if (snapshot.trialEndsAt) {
    const parsed = Date.parse(snapshot.trialEndsAt);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (snapshot.trialStartedAt) {
    const parsed = Date.parse(snapshot.trialStartedAt);
    return Number.isNaN(parsed) ? null : parsed + trialDays * DAY_MS;
  }
  return null;
}

function checkTrialExpiry(
  before: QuotaWorkspaceProjection,
  after: QuotaWorkspaceProjection,
  snapshot: QuotaCheckSnapshot,
  nowMs: number,
): QuotaTransitionResult | null {
  const trialDays = getPlan(snapshot.planId).autopilotTrialDays;
  if (trialDays === null || !after.masterAutopilotEnabled) return null;

  const trialEndsMs = resolveTrialEndMs(snapshot, trialDays);
  if (trialEndsMs === null || nowMs < trialEndsMs) return null;

  const beforeActiveIds = new Set(before.loops.filter((l) => l.isActive).map((l) => l.id));
  const afterActive = after.loops.filter((l) => l.isActive);
  const hasNewActive = afterActive.some((l) => !beforeActiveIds.has(l.id));
  const isActivating =
    (after.masterAutopilotEnabled && !before.masterAutopilotEnabled) ||
    hasNewActive ||
    afterActive.length > beforeActiveIds.size;

  if (!isActivating) return null;

  return {
    allowed: false,
    code: 'AUTOPILOT_TRIAL_EXPIRED',
    used: trialDays,
    limit: trialDays,
    message: `Your ${trialDays}-day trial has ended. Existing profiles and manual review remain available.`,
  };
}

/** Pure before/after entitlement transition check. Never mutates state or deletes over-limit data. */
export function checkWorkspaceQuotaTransition(
  input: WorkspaceQuotaTransitionInput,
): QuotaTransitionResult {
  const nowMs = (input.now ?? new Date()).getTime();
  return (
    checkProfileCap(input.before, input.after, input.snapshot.roleProfilesLimit) ??
    checkActiveLoopCap(input.before, input.after, input.snapshot.activeLoopsLimit) ??
    checkTrialExpiry(input.before, input.after, input.snapshot, nowMs) ??
    { allowed: true }
  );
}

/** Returns true only on the very first activation of a trial-bearing plan. */
export function shouldStartTrialOnActivation(
  snapshot: QuotaCheckSnapshot,
  activating: boolean,
): boolean {
  if (!activating) return false;
  if (getPlan(snapshot.planId).autopilotTrialDays === null) return false;
  return snapshot.trialStartedAt === null && snapshot.trialEndsAt === null;
}

interface LockManagerLike {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
}

const fallbackLockChains = new Map<string, Promise<unknown>>();

function getWebLocks(): LockManagerLike | null {
  const nav = (globalThis as { navigator?: { locks?: LockManagerLike } }).navigator;
  return nav?.locks && typeof nav.locks.request === 'function' ? nav.locks : null;
}

/** Serializes in-app export requests across tabs via Web Locks when available, with an in-process queue fallback. */
export async function serializeCrossTabExport<T>(
  key: string,
  fn: () => Promise<T>,
): Promise<T> {
  const lockName = `ja-export:${key}`;
  const locks = getWebLocks();
  if (locks) {
    return locks.request(lockName, () => fn());
  }
  const previous = fallbackLockChains.get(lockName) ?? Promise.resolve();
  const next = previous.then(() => fn(), () => fn());
  const tail = next.then(() => undefined, () => undefined);
  fallbackLockChains.set(lockName, tail);
  try {
    return await next;
  } finally {
    if (fallbackLockChains.get(lockName) === tail) {
      fallbackLockChains.delete(lockName);
    }
  }
}
