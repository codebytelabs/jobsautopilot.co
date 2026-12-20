import {
  DEFAULT_ANSWER_VAULT,
  type AppliedApplication,
  type AutopilotActivityEvent,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
} from '@ja/core/types';
import { INITIAL_AUTOPILOT_STATE } from './seed-state';
import { isConfirmedSelfReported } from './submission-state';

export const CURRENT_WORKSPACE_SCHEMA_VERSION = 2;

export interface MigrateWorkspaceOptions {
  stripSampleFixtures?: boolean;
}

interface SeedAppFingerprint {
  jobId: string;
  company: string;
  roleTitle: string;
  appliedAtLabel: string;
  latestNote: string;
}

interface SeedEventFingerprint {
  jobId: string | undefined;
  company: string;
  roleTitle: string;
  actionType: AutopilotActivityEvent['actionType'];
  summary: string;
}

const SEED_APP_FINGERPRINTS = new Map<string, SeedAppFingerprint>(
  INITIAL_AUTOPILOT_STATE.applications.map((app) => [
    app.id,
    {
      jobId: app.jobId,
      company: app.company,
      roleTitle: app.roleTitle,
      appliedAtLabel: app.appliedAtLabel,
      latestNote: app.latestNote,
    },
  ]),
);

const SEED_EVENT_FINGERPRINTS = new Map<string, SeedEventFingerprint>(
  INITIAL_AUTOPILOT_STATE.activityFeed.map((evt) => [
    evt.id,
    {
      jobId: evt.jobId,
      company: evt.company,
      roleTitle: evt.roleTitle,
      actionType: evt.actionType,
      summary: evt.summary,
    },
  ]),
);

export function isExactSeedBaseCv(baseCv: BaseCvProfile): boolean {
  const seed = INITIAL_AUTOPILOT_STATE.baseCv;
  const hasSeedExp = baseCv.experiences.some(
    (exp) => exp.id === 'exp-payflow' && exp.company === 'PayFlow Systems',
  );
  return (
    baseCv.fullName === seed.fullName &&
    baseCv.sourceFileName === seed.sourceFileName &&
    (baseCv.email === seed.email || hasSeedExp)
  );
}

export function isExactSeedSampleWorkspace(state: AutopilotWorkspaceState): boolean {
  const seed = INITIAL_AUTOPILOT_STATE;
  const matchesTrackingEmail =
    state.settings.inboundTrackingEmail === seed.settings.inboundTrackingEmail;
  return isExactSeedBaseCv(state.baseCv) && (matchesTrackingEmail || state.baseCv.email === seed.baseCv.email);
}

function isSeedApplicationFixture(app: AppliedApplication): boolean {
  const fp = SEED_APP_FINGERPRINTS.get(app.id);
  if (!fp) return false;
  return (
    app.jobId === fp.jobId &&
    app.company === fp.company &&
    app.roleTitle === fp.roleTitle &&
    (app.latestNote === fp.latestNote || app.appliedAtLabel === fp.appliedAtLabel)
  );
}

function isSeedEventFixture(evt: AutopilotActivityEvent): boolean {
  const fp = SEED_EVENT_FINGERPRINTS.get(evt.id);
  if (!fp) return false;
  return (
    evt.jobId === fp.jobId &&
    evt.company === fp.company &&
    evt.roleTitle === fp.roleTitle &&
    evt.actionType === fp.actionType &&
    evt.summary === fp.summary
  );
}

function migrateApplicationRecord(app: AppliedApplication): AppliedApplication {
  if (isConfirmedSelfReported(app)) {
    return { ...app, submissionUnverified: false };
  }
  if (app.stage === 'auto_applied') {
    return {
      ...app,
      submission: null,
      submissionUnverified: true,
    };
  }
  return {
    ...app,
    submission: app.submission ?? null,
    ...(app.submissionUnverified ? { submissionUnverified: true } : {}),
  };
}

function hydrateSeedContactIfFixture(baseCv: BaseCvProfile): BaseCvProfile {
  const seedCv = INITIAL_AUTOPILOT_STATE.baseCv;
  if (
    baseCv.fullName === seedCv.fullName &&
    baseCv.sourceFileName === seedCv.sourceFileName
  ) {
    return {
      ...baseCv,
      email: baseCv.email ?? seedCv.email,
      phone: baseCv.phone ?? seedCv.phone,
      linkedinUrl: baseCv.linkedinUrl ?? seedCv.linkedinUrl,
      githubUrl: baseCv.githubUrl ?? seedCv.githubUrl,
    };
  }
  return baseCv;
}

export function remediateLegacyActiveLoops(
  state: AutopilotWorkspaceState,
  activeLoopsLimit: number,
): AutopilotWorkspaceState {
  const safeLimit = Math.max(0, activeLoopsLimit);
  let activeSeen = 0;
  let changed = false;
  const loops = state.loops.map((loop) => {
    if (!loop.isActive) return loop;
    if (activeSeen < safeLimit) {
      activeSeen += 1;
      return loop;
    }
    changed = true;
    return { ...loop, isActive: false };
  });
  return changed ? { ...state, loops } : state;
}

export function migrateWorkspaceState(
  state: AutopilotWorkspaceState,
  options: MigrateWorkspaceOptions = {},
): AutopilotWorkspaceState {
  const stripFixtures = options.stripSampleFixtures === true;
  const filteredApps = stripFixtures
    ? state.applications.filter((app) => !isSeedApplicationFixture(app))
    : state.applications;
  const filteredEvents = stripFixtures
    ? state.activityFeed.filter((evt) => !isSeedEventFixture(evt))
    : state.activityFeed;
  const applications = filteredApps.map(migrateApplicationRecord);
  const baseCv = stripFixtures ? state.baseCv : hydrateSeedContactIfFixture(state.baseCv);
  const confirmedByLoop = new Map<string, number>();
  for (const app of applications) {
    if (isConfirmedSelfReported(app)) {
      confirmedByLoop.set(app.loopId, (confirmedByLoop.get(app.loopId) ?? 0) + 1);
    }
  }
  const loops = state.loops.map((loop) => ({
    ...loop,
    stats: {
      ...loop.stats,
      autoAppliedCount: confirmedByLoop.get(loop.id) ?? 0,
    },
  }));
  return {
    ...state,
    baseCv,
    loops,
    applications,
    activityFeed: filteredEvents,
    answerVault: state.answerVault ?? DEFAULT_ANSWER_VAULT,
    studioSnapshotsByJob: state.studioSnapshotsByJob ?? {},
    schemaVersion: CURRENT_WORKSPACE_SCHEMA_VERSION,
  };
}
