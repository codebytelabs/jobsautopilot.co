// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppliedApplication, AutopilotWorkspaceState, PortalJob, ProfileLoop } from '@ja/core/types';
import { GET as legacyListGet, POST as legacyListPost } from '../src/app/api/v1/applications/route';
import { GET as legacyItemGet, PATCH as legacyItemPatch } from '../src/app/api/v1/applications/[id]/route';
import { POST as legacyConfirmPost } from '../src/app/api/v1/applications/confirm/route';
import { POST as legacyDossierPost } from '../src/app/api/v1/applications/[id]/dossier/route';
import { POST as legacyNegotiatePost } from '../src/app/api/v1/applications/[id]/negotiate/route';
import { POST as autopilotApplyPost } from '../src/app/api/v1/autopilot/apply/route';
import { GET as autopilotStateGet } from '../src/app/api/v1/autopilot/state/route';
import { AppliedView } from '../src/components/applied/applied-view';
import { AutopilotProvider, useAutopilot } from '../src/lib/autopilot/autopilot-provider';
import { DEMO_STORAGE_KEY, STORAGE_KEY } from '../src/lib/autopilot/cloud-sync';
import {
  applySingleJob,
  confirmExternalSubmission,
  executeAutopilotBatch,
  moveApplicationStageSafe,
  prepareApplicationPacket,
  undoSubmissionRecord,
} from '../src/lib/autopilot/engine-runner';
import { createCleanWorkspaceState, INITIAL_AUTOPILOT_STATE } from '../src/lib/autopilot/seed-state';
import {
  POST_SUBMISSION_STAGES,
} from '../src/lib/autopilot/submission-mutations';
import {
  CONFIRM_SUBMISSION_QUESTION,
  countConfirmedSubmissions,
  getSubmissionLabel,
} from '../src/lib/autopilot/submission-state';
import { migrateWorkspaceState } from '../src/lib/autopilot/workspace-migration';
import {
  getReleaseMode,
  isBackgroundPrepEnabled,
  isCheckoutEnabled,
  isCloudSyncEnabled,
  isDemoMode,
  isInboundEnabled,
  isQuickFillEnabled,
} from '../src/lib/release-mode';

function makeRealUserState(fullName = 'Alex Rivera'): AutopilotWorkspaceState {
  const loop: ProfileLoop = {
    id: 'loop-user-1',
    name: 'Platform Engineer',
    roleTitles: ['Platform Engineer'],
    targetCountries: ['SG'],
    workModes: ['remote', 'hybrid'],
    minSalaryUsd: 120000,
    currency: 'SGD',
    stretchMode: 'smart_restitch',
    autopilotMode: 'full_autopilot',
    dreamThreshold: 92,
    dailyLimit: 10,
    visaSponsorshipNeeded: false,
    isActive: true,
    highlightedSkills: ['Go', 'Kubernetes'],
    accentAngle: '',
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
  const job: PortalJob = {
    id: 'job-real-1',
    title: 'Backend Engineer',
    company: 'Stripe',
    location: 'Singapore',
    countryCode: 'SG',
    workMode: 'hybrid',
    salaryLabel: '',
    salaryMinUsd: 0,
    atsProvider: 'Greenhouse',
    directAutoApplySupported: true,
    hasCaptchaOrLoginWall: false,
    visaFriendly: false,
    verifiedActive: false,
    postedAgo: '1h ago',
    matchedLoopId: loop.id,
    matchScore: 88,
    matchReasons: ['Matches Go'],
    requiredSkills: ['Go', 'Kubernetes'],
    descriptionSummary: 'Build backend services.',
    sourceUrl: '',
    status: 'discovered',
  };
  const base = createCleanWorkspaceState(
    {
      fullName,
      headline: 'Backend Engineer',
      location: 'Singapore',
      email: 'alex.real.user@personal-domain.test',
      summary: 'Experienced backend engineer.',
      skills: ['Go', 'Kubernetes'],
      education: 'NUS',
      languages: ['English'],
      experiences: [
        {
          id: 'exp-real-1',
          roleTitle: 'Engineer',
          company: 'RealTech Pte Ltd',
          period: '2022 - Present',
          location: 'Singapore',
          bullets: ['Built Go APIs serving 10k req/min.'],
        },
      ],
      sourceFileName: 'alex_real_cv_2026.pdf',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    [loop],
  );
  return { ...base, jobs: [job], settings: { ...base.settings, masterAutopilotEnabled: true } };
}

function TelemetryProbe(): React.ReactElement {
  const { state, prepareApplication, confirmExternalSubmission: confirm } = useAutopilot();
  return (
    <div>
      <span data-testid="confirmed-count">{countConfirmedSubmissions(state.applications)}</span>
      <span data-testid="apps-count">{state.applications.length}</span>
      <button type="button" onClick={() => prepareApplication('job-real-1')}>Prep</button>
      <button
        type="button"
        onClick={() => {
          const app = state.applications[0];
          if (app) confirm(app.id, { confirmed: true });
        }}
      >
        Confirm
      </button>
    </div>
  );
}

describe('LR-01 release-mode seam', () => {
  it('defaults to guided_pilot (fail-closed) when missing or invalid', () => {
    expect(getReleaseMode(undefined)).toBe('guided_pilot');
    expect(getReleaseMode('')).toBe('guided_pilot');
    expect(getReleaseMode('bogus_mode')).toBe('guided_pilot');
    const pilot = getReleaseMode('guided_pilot');
    expect(isDemoMode(pilot)).toBe(false);
    expect(isQuickFillEnabled(pilot)).toBe(false);
    expect(isCloudSyncEnabled(pilot)).toBe(false);
    expect(isCheckoutEnabled(pilot)).toBe(false);
    expect(isInboundEnabled(pilot)).toBe(false);
    expect(isBackgroundPrepEnabled(pilot)).toBe(false);
  });

  it('enables capabilities only in their explicit deploy modes', () => {
    expect(isQuickFillEnabled('ashby_opt_in')).toBe(true);
    expect(isCloudSyncEnabled('ashby_opt_in')).toBe(false);
    expect(isCloudSyncEnabled('public_free')).toBe(true);
    expect(isCheckoutEnabled('public_free')).toBe(false);
    expect(isCheckoutEnabled('public_paid')).toBe(true);
    expect(isDemoMode('demo')).toBe(true);
  });
});

describe('LR-01 submission lifecycle invariants', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ok: true }) })));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('clean workspace has zero sample rows and silent cycle/prep never counts a send', () => {
    const clean = createCleanWorkspaceState();
    expect(clean.applications).toHaveLength(0);
    expect(clean.jobs).toHaveLength(0);
    expect(clean.activityFeed).toHaveLength(0);

    const state = makeRealUserState();
    const batch = executeAutopilotBatch(state);
    expect(batch.summary.autoApplied).toBe(0);
    expect(batch.summary.prepared).toBe(1);
    expect(countConfirmedSubmissions(batch.nextState.applications)).toBe(0);
    expect(batch.nextState.loops[0]!.stats.autoAppliedCount).toBe(0);
    expect(batch.nextState.applications[0]!.stage).toBe('needs_1click');
    expect(getSubmissionLabel(batch.nextState.applications[0]!)).toBe('Packet prepared');
    expect(batch.nextState.jobs[0]!.status).toBe('needs_1click');

    const viaApply = applySingleJob(state, 'job-real-1');
    expect(countConfirmedSubmissions(viaApply.applications)).toBe(0);
    expect(viaApply.applications[0]!.stage).toBe('needs_1click');
  });

  it('prevents stage move/drag from promoting prepared item and keeps confirmation idempotent', () => {
    const state = makeRealUserState();
    const prepped = prepareApplicationPacket(state, 'job-real-1');
    expect(prepped.created).toBe(true);
    const appId = prepped.application!.id;

    // Duplicate prepare does not duplicate rows or events
    const preppedAgain = prepareApplicationPacket(prepped.nextState, 'job-real-1');
    expect(preppedAgain.created).toBe(false);
    expect(preppedAgain.nextState.applications).toHaveLength(1);

    // Stage move cannot promote to auto_applied or any post-submission stage
    expect(Array.from(POST_SUBMISSION_STAGES).sort()).toEqual(['auto_applied', 'interview', 'offer', 'screening']);
    for (const blockedStage of ['auto_applied', 'screening', 'interview', 'offer'] as const) {
      const afterMove = moveApplicationStageSafe(prepped.nextState, appId, blockedStage);
      expect(afterMove).toBe(prepped.nextState);
      expect(afterMove.applications[0]!.stage).toBe('needs_1click');
      expect(countConfirmedSubmissions(afterMove.applications)).toBe(0);
    }
    const afterMove = moveApplicationStageSafe(prepped.nextState, appId, 'auto_applied');
    expect(afterMove.applications[0]!.stage).toBe('needs_1click');
    expect(countConfirmedSubmissions(afterMove.applications)).toBe(0);

    // confirmed: false is a no-op
    const denied = confirmExternalSubmission(afterMove, appId, { confirmed: false });
    expect(denied.recorded).toBe(false);
    expect(countConfirmedSubmissions(denied.nextState.applications)).toBe(0);

    // Explicit confirmation succeeds even when job has no URL
    const firstConfirm = confirmExternalSubmission(afterMove, appId, {
      confirmed: true,
      confirmedAt: '2026-12-20T10:00:00.000Z',
    });
    expect(firstConfirm.recorded).toBe(true);
    expect(getSubmissionLabel(firstConfirm.application!)).toBe('Submitted by you');
    expect(firstConfirm.application!.submission).toEqual({
      kind: 'self_reported',
      confirmedAt: '2026-12-20T10:00:00.000Z',
    });
    expect(countConfirmedSubmissions(firstConfirm.nextState.applications)).toBe(1);

    // Once confirmed, all post-submission stages unlock cleanly
    for (const unlockedStage of ['screening', 'interview', 'offer'] as const) {
      const moved = moveApplicationStageSafe(firstConfirm.nextState, appId, unlockedStage);
      expect(moved.applications[0]!.stage).toBe(unlockedStage);
    }

    // Double-click repeat is idempotent: preserves timestamp & avoids duplicate events
    const eventCountBefore = firstConfirm.nextState.activityFeed.length;
    const secondConfirm = confirmExternalSubmission(firstConfirm.nextState, appId, {
      confirmed: true,
      confirmedAt: '2026-12-20T11:00:00.000Z',
    });
    expect(secondConfirm.recorded).toBe(false);
    expect(secondConfirm.application!.submission?.confirmedAt).toBe('2026-12-20T10:00:00.000Z');
    expect(secondConfirm.nextState.activityFeed.length).toBe(eventCountBefore);

    // Undo clears submission record while preserving independent note
    const withCustomNote: AutopilotWorkspaceState = {
      ...secondConfirm.nextState,
      applications: secondConfirm.nextState.applications.map((a) =>
        a.id === appId ? { ...a, latestNote: 'Follow up with recruiter Tuesday', stage: 'screening' } : a,
      ),
    };
    const undone = undoSubmissionRecord(withCustomNote, appId);
    expect(undone.undone).toBe(true);
    expect(undone.application!.submission).toBeNull();
    expect(undone.application!.stage).toBe('screening');
    expect(undone.application!.latestNote).toBe('Follow up with recruiter Tuesday');
    expect(countConfirmedSubmissions(undone.nextState.applications)).toBe(0);
  });

  it('migration retains genuinely named Alex Rivera & downgrades legacy submitted rows without evidence', () => {
    const realAlex = makeRealUserState('Alex Rivera');
    const prepped = prepareApplicationPacket(realAlex, 'job-real-1').nextState;
    const legacySubmitted: AppliedApplication = {
      ...prepped.applications[0]!,
      id: 'app-user-legacy',
      stage: 'auto_applied',
      appliedAtLabel: '2d ago',
      latestNote: 'Keep my note safe',
      submission: null,
    };
    const mixed: AutopilotWorkspaceState = {
      ...prepped,
      applications: [legacySubmitted, ...INITIAL_AUTOPILOT_STATE.applications],
      activityFeed: [...INITIAL_AUTOPILOT_STATE.activityFeed],
    };

    const once = migrateWorkspaceState(mixed, { stripSampleFixtures: true });
    const twice = migrateWorkspaceState(once, { stripSampleFixtures: true });
    expect(twice).toEqual(once);
    expect(once.baseCv.fullName).toBe('Alex Rivera');
    expect(once.applications).toHaveLength(1);
    expect(once.applications[0]!.id).toBe('app-user-legacy');
    expect(once.applications[0]!.appliedAtLabel).toBe('2d ago');
    expect(once.applications[0]!.latestNote).toBe('Keep my note safe');
    expect(getSubmissionLabel(once.applications[0]!)).toBe('Submission unverified');
    expect(countConfirmedSubmissions(once.applications)).toBe(0);
    expect(once.activityFeed).toHaveLength(0);
  });

  it('dialog asks exact question, Not yet is no-op, Yes records once & emits separated telemetry', () => {
    const events: string[] = [];
    const listener = (e: Event): void => {
      const detail = (e as CustomEvent<{ event: string }>).detail;
      events.push(detail.event);
    };
    window.addEventListener('ja:lifecycle-telemetry', listener);
    const state = makeRealUserState();
    const prepped = prepareApplicationPacket(state, 'job-real-1').nextState;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prepped));

    render(
      <AutopilotProvider>
        <AppliedView />
        <TelemetryProbe />
      </AutopilotProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Review application/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(CONFIRM_SUBMISSION_QUESTION)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Not yet' }));
    expect(screen.getByTestId('confirmed-count')).toHaveTextContent('0');

    // Unconfirmed board & table disable post-submission stage options
    const boardSelect = screen.getByLabelText(/Move Stripe stage/i);
    for (const label of ['Submitted', 'Screening', 'Interview', 'Offer']) {
      expect(within(boardSelect).getByRole('option', { name: label })).toBeDisabled();
    }
    expect(within(boardSelect).getByRole('option', { name: 'Archived' })).not.toBeDisabled();
    expect(screen.getByText('Confirm submission first')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Table$/i }));
    const tableSelect = screen.getByLabelText(/Stage for Stripe/i);
    for (const label of ['Submitted', 'Screening', 'Interview', 'Offer']) {
      expect(within(tableSelect).getByRole('option', { name: label })).toBeDisabled();
    }
    expect(within(tableSelect).getByRole('option', { name: 'Archived' })).not.toBeDisabled();
    expect(screen.getByText('Confirm submission first')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Review application/i }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, I submitted it' }));
    expect(screen.getByTestId('confirmed-count')).toHaveTextContent('1');
    expect(events).toEqual(['submission_recorded']);
    const unlockedSelect = screen.getByLabelText(/Stage for Stripe/i);
    for (const label of ['Submitted', 'Screening', 'Interview', 'Offer']) {
      expect(within(unlockedSelect).getByRole('option', { name: label })).not.toBeDisabled();
    }
    window.removeEventListener('ja:lifecycle-telemetry', listener);
  });

  it('keeps isolated storage keys between pilot and demo workspaces', () => {
    expect(DEMO_STORAGE_KEY).not.toBe(STORAGE_KEY);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(makeRealUserState('Pilot User')));
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(INITIAL_AUTOPILOT_STATE));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).baseCv.fullName).toBe('Pilot User');
    expect(JSON.parse(window.localStorage.getItem(DEMO_STORAGE_KEY)!).baseCv.fullName).toBe('Alex Rivera');
  });
});

describe('LR-01 API lockdown', () => {
  it('returns 410 LEGACY_TRACKER_DISABLED for all /api/v1/applications/** routes', async () => {
    const req = new Request('http://localhost/api/v1/applications');
    const responses = await Promise.all([
      legacyListGet(req),
      legacyListPost(req),
      legacyItemGet(req),
      legacyItemPatch(req),
      legacyConfirmPost(req),
      legacyDossierPost(req),
      legacyNegotiatePost(req),
    ]);
    for (const res of responses) {
      expect(res.status).toBe(410);
      const body = (await res.json()) as { error?: { code?: string } };
      expect(body.error?.code).toBe('LEGACY_TRACKER_DISABLED');
    }
  });

  it('makes /api/v1/autopilot/apply prepare-only without fixture lookup', async () => {
    const state = makeRealUserState();
    const missingRes = await autopilotApplyPost(
      new Request('http://localhost/api/v1/autopilot/apply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          jobId: 'job-stripe',
          baseCv: state.baseCv,
          loop: state.loops[0],
        }),
      }),
    );
    expect(missingRes.status).toBe(404);

    const okRes = await autopilotApplyPost(
      new Request('http://localhost/api/v1/autopilot/apply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          jobId: state.jobs[0]!.id,
          baseCv: state.baseCv,
          loop: state.loops[0],
          job: state.jobs[0],
        }),
      }),
    );
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as { submissionStatus: string; application: AppliedApplication };
    expect(body.submissionStatus).toBe('packet_prepared');
    expect(body.application.stage).toBe('needs_1click');
    expect(body.application.submission).toBeNull();
  });

  it('returns clean empty state (no seed bootstrap) from GET /api/v1/autopilot/state', async () => {
    const res = await autopilotStateGet(new Request('http://localhost/api/v1/autopilot/state'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: AutopilotWorkspaceState };
    expect(body.data.applications).toHaveLength(0);
    expect(body.data.jobs).toHaveLength(0);
    expect(body.data.baseCv.fullName).toBe('');
  });
});
