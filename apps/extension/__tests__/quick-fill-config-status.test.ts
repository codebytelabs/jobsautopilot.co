import { describe, expect, it, vi } from 'vitest';
import {
  QUICK_FILL_RUNTIME_MSG,
  deriveQuickFillUiState,
  type QuickFillAckPayload,
} from '../lib/quick-fill-protocol';
import { MemorySessionStore } from '../lib/quick-fill-session';
import { createQuickFillWorker } from '../lib/quick-fill-worker';
import {
  evaluateRemoteConfigGate,
  type CachedRemoteConfig,
} from '../lib/remote-config';

const RUNTIME_ID = 'ext-test-id';
const APP_ORIGIN = 'https://jobsautopilot.co';
const ASHBY_ORIGIN = 'https://jobs.ashbyhq.com';
const TARGET_URL = 'https://jobs.ashbyhq.com/acme/12345';
const basics = { name: 'Alex Rivera', email: 'alex@example.com' };
const appSender = { id: RUNTIME_ID, url: `${APP_ORIGIN}/studio`, frameId: 0, tab: { id: 10 } };

function makeValidConfig(overrides: Partial<CachedRemoteConfig['config']> = {}): CachedRemoteConfig {
  return {
    config: {
      adapters_enabled: true,
      max_per_company_per_week: 3,
      max_per_day: 15,
      min_spacing_sec: 120,
      global_kill_switch: false,
      disabled_adapters: [],
      ...overrides,
    },
    disabled: false,
    fetchedAt: 1_000_000,
    verified: true,
  };
}

describe('LR-06 quick-fill failure states, config gate, and status helpers', () => {
  it('fails closed on unsupported host, tab-open failure, tab close, sign-out, and disabled config', async () => {
    const sessionStore = new MemorySessionStore();
    const acks: Array<{ tabId: number; ack: QuickFillAckPayload }> = [];
    const worker = createQuickFillWorker({
      runtimeId: RUNTIME_ID,
      sessionStore,
      allowedAppOrigins: [APP_ORIGIN],
      allowedTargetOrigins: [ASHBY_ORIGIN],
      allowLoopbackHttp: false,
      getConfigGate: async () => ({ ok: true, config: makeValidConfig().config }),
      openTargetTab: async () => 42,
      sendAckToOriginTab: async (tabId, ack) => { acks.push({ tabId, ack }); },
      now: () => 1_000_000,
    });

    const gh = await worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 1, correlationId: 'corr-gh', jobId: 'job-gh', targetUrl: 'https://boards.greenhouse.io/acme/jobs/1', basics },
      appSender,
    );
    expect((gh.response as QuickFillAckPayload).status).toBe('unsupported');

    const popupBlocked = createQuickFillWorker({
      runtimeId: RUNTIME_ID,
      sessionStore: new MemorySessionStore(),
      allowedAppOrigins: [APP_ORIGIN],
      allowedTargetOrigins: [ASHBY_ORIGIN],
      allowLoopbackHttp: false,
      getConfigGate: async () => ({ ok: true, config: makeValidConfig().config }),
      openTargetTab: vi.fn(async () => null),
      sendAckToOriginTab: async () => undefined,
    });
    const blockedRes = await popupBlocked.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 1, correlationId: 'corr-pop', jobId: 'job-pop', targetUrl: TARGET_URL, basics },
      appSender,
    );
    expect((blockedRes.response as QuickFillAckPayload).status).toBe('error');
    expect((blockedRes.response as QuickFillAckPayload).reason).toBe('tab_open_failed');

    await worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 1, correlationId: 'corr-close', jobId: 'job-close', targetUrl: TARGET_URL, basics },
      appSender,
    );
    await worker.handleTabClosed(42);
    expect(acks[0]?.ack.status).toBe('error');
    expect(acks[0]?.ack.reason).toBe('tab_closed');
    expect(sessionStore.size()).toBe(0);

    await worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 1, correlationId: 'corr-so', jobId: 'job-so', targetUrl: TARGET_URL, basics },
      appSender,
    );
    expect(await worker.handleMessage({ type: QUICK_FILL_RUNTIME_MSG.SIGN_OUT, version: 1 }, appSender)).toEqual({
      handled: true,
      response: { ok: true, cleared: 1 },
    });
    expect(sessionStore.size()).toBe(0);

    const disabledWorker = createQuickFillWorker({
      runtimeId: RUNTIME_ID,
      sessionStore: new MemorySessionStore(),
      allowedAppOrigins: [APP_ORIGIN],
      allowedTargetOrigins: [ASHBY_ORIGIN],
      allowLoopbackHttp: false,
      getConfigGate: async () => ({ ok: false, reason: 'config_disabled' }),
      openTargetTab: async () => 42,
      sendAckToOriginTab: async () => undefined,
    });
    const disabledRes = await disabledWorker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 1, correlationId: 'corr-dis', jobId: 'job-dis', targetUrl: TARGET_URL, basics },
      appSender,
    );
    expect((disabledRes.response as QuickFillAckPayload).status).toBe('unsupported');
    expect((disabledRes.response as QuickFillAckPayload).reason).toBe('config_disabled');
  });

  it('evaluates remote config gate fail-closed across missing, unverified, expired, and disabled states', () => {
    const now = 1_000_000;
    expect(evaluateRemoteConfigGate(null, 'ashby', now)).toEqual({ ok: false, reason: 'config_missing' });
    expect(evaluateRemoteConfigGate({ ...makeValidConfig(), verified: false }, 'ashby', now)).toEqual({
      ok: false,
      reason: 'config_unverified',
    });
    expect(evaluateRemoteConfigGate({ ...makeValidConfig(), fetchedAt: now - 25 * 60 * 60 * 1000 }, 'ashby', now)).toEqual({
      ok: false,
      reason: 'config_expired',
    });
    expect(
      evaluateRemoteConfigGate(makeValidConfig({ expires_at: new Date(now - 1000).toISOString() }), 'ashby', now),
    ).toEqual({ ok: false, reason: 'config_expired' });
    expect(evaluateRemoteConfigGate(makeValidConfig({ global_kill_switch: true }), 'ashby', now)).toEqual({
      ok: false,
      reason: 'config_disabled',
    });
    expect(evaluateRemoteConfigGate(makeValidConfig({ disabled_adapters: ['ashby'] }), 'ashby', now)).toEqual({
      ok: false,
      reason: 'config_disabled',
    });
    expect(evaluateRemoteConfigGate(makeValidConfig(), 'ashby', now).ok).toBe(true);
  });

  it('distinguishes UI status states cleanly', () => {
    expect(deriveQuickFillUiState({ installed: false, configOk: true, targetSupported: true }).kind).toBe(
      'not_installed',
    );
    expect(deriveQuickFillUiState({ installed: true, configOk: false, targetSupported: true }).kind).toBe(
      'unavailable',
    );
    expect(deriveQuickFillUiState({ installed: true, configOk: true, targetSupported: false }).kind).toBe(
      'unsupported',
    );
    expect(
      deriveQuickFillUiState({ installed: true, configOk: true, targetSupported: true, jobId: 'job-1' }),
    ).toEqual({ kind: 'ready_for_job', label: 'Ready for this job', jobId: 'job-1' });
    expect(
      deriveQuickFillUiState({
        installed: true,
        configOk: true,
        targetSupported: true,
        jobId: 'job-1',
        lastAck: { status: 'filled', filledCount: 3, skippedCount: 2 },
      }),
    ).toEqual({ kind: 'filled', label: 'filled 3 fields', filledCount: 3, skippedCount: 2 });
  });
});
