import { describe, expect, it, vi } from 'vitest';
import {
  QUICK_FILL_PAGE_MSG,
  QUICK_FILL_PROTOCOL_VERSION,
  QUICK_FILL_RUNTIME_MSG,
  QUICK_FILL_TTL_MS,
  QuickFillStageRequestSchema,
  type QuickFillAckPayload,
} from '../lib/quick-fill-protocol';
import { MemorySessionStore } from '../lib/quick-fill-session';
import { createQuickFillWorker, type QuickFillWorkerDeps } from '../lib/quick-fill-worker';
import type { RemoteConfigGateResult } from '../lib/remote-config';

const RUNTIME_ID = 'ext-test-id';
const APP_ORIGIN = 'https://jobsautopilot.co';
const ASHBY_ORIGIN = 'https://jobs.ashbyhq.com';
const TARGET_URL = 'https://jobs.ashbyhq.com/acme/12345/application?utm_source=ja';
const CLEAN_TARGET_URL = 'https://jobs.ashbyhq.com/acme/12345';

const validBasics = {
  name: 'Alex Rivera',
  email: 'alex@example.com',
  phone: '+1 415 555 0100',
  linkedinUrl: 'https://linkedin.com/in/alex-rivera',
  githubUrl: 'https://github.com/alexrivera',
  portfolioUrl: 'https://alex.dev',
};

function makeHarness(overrides: Partial<QuickFillWorkerDeps> = {}) {
  let nowMs = 1_000_000;
  const sessionStore = overrides.sessionStore ?? new MemorySessionStore();
  const acks: Array<{ tabId: number; ack: QuickFillAckPayload }> = [];
  const openTargetTab = overrides.openTargetTab ?? vi.fn(async () => 42);
  const getConfigGate =
    overrides.getConfigGate ??
    vi.fn(async (): Promise<RemoteConfigGateResult> => ({
      ok: true,
      config: {
        adapters_enabled: true,
        max_per_company_per_week: 3,
        max_per_day: 15,
        min_spacing_sec: 120,
        global_kill_switch: false,
      },
    }));

  const worker = createQuickFillWorker({
    runtimeId: RUNTIME_ID,
    sessionStore,
    allowedAppOrigins: [APP_ORIGIN],
    allowedTargetOrigins: [ASHBY_ORIGIN],
    allowLoopbackHttp: false,
    getConfigGate,
    openTargetTab,
    sendAckToOriginTab: async (originTabId, ack) => {
      acks.push({ tabId: originTabId, ack });
    },
    now: () => nowMs,
    ...overrides,
  });

  return { worker, sessionStore, acks, openTargetTab, setNow: (ms: number) => { nowMs = ms; } };
}

const appSender = { id: RUNTIME_ID, url: `${APP_ORIGIN}/studio`, frameId: 0, tab: { id: 10 } };
const targetSender = { id: RUNTIME_ID, url: TARGET_URL, frameId: 0, tab: { id: 42 } };

describe('LR-06 quick-fill worker handoff', () => {
  it('completes stage -> claim -> ack lifecycle with single-use session storage across restart', async () => {
    const h = makeHarness();
    const staged = await h.worker.handleMessage(
      {
        type: QUICK_FILL_RUNTIME_MSG.STAGE,
        version: QUICK_FILL_PROTOCOL_VERSION,
        correlationId: 'corr-001',
        jobId: 'job-ashby-1',
        targetUrl: TARGET_URL,
        basics: validBasics,
      },
      appSender,
    );
    expect(staged).toEqual({
      handled: true,
      response: { ok: true, targetTabId: 42, correlationId: 'corr-001', jobId: 'job-ashby-1' },
    });
    expect(h.openTargetTab).toHaveBeenCalledWith(CLEAN_TARGET_URL);

    const restarted = makeHarness({ sessionStore: h.sessionStore });
    const claim = await restarted.worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.CLAIM_PAYLOAD, version: 1, pageUrl: CLEAN_TARGET_URL },
      targetSender,
    );
    expect(claim).toEqual({
      handled: true,
      response: { ok: true, correlationId: 'corr-001', jobId: 'job-ashby-1', basics: validBasics },
    });

    const secondClaim = await restarted.worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.CLAIM_PAYLOAD, version: 1, pageUrl: CLEAN_TARGET_URL },
      targetSender,
    );
    expect(secondClaim).toEqual({
      handled: true,
      response: { ok: false, status: 'no_fields', reason: 'no_staged_record' },
    });

    const forgedAck = await restarted.worker.handleMessage(
      {
        type: QUICK_FILL_RUNTIME_MSG.REPORT_ACK,
        version: 1,
        correlationId: 'corr-forged',
        jobId: 'job-ashby-1',
        status: 'filled',
        filledCount: 99,
        skippedCount: 0,
      },
      targetSender,
    );
    expect(forgedAck).toEqual({ handled: true, response: { ok: false, reason: 'ack_binding_mismatch' } });

    const ackRes = await restarted.worker.handleMessage(
      {
        type: QUICK_FILL_RUNTIME_MSG.REPORT_ACK,
        version: 1,
        correlationId: 'corr-001',
        jobId: 'job-ashby-1',
        status: 'filled',
        filledCount: 3,
        skippedCount: 2,
      },
      targetSender,
    );
    expect(ackRes).toEqual({ handled: true, response: { ok: true } });
    expect(restarted.acks[0]).toEqual({
      tabId: 10,
      ack: {
        type: QUICK_FILL_PAGE_MSG.ACK,
        version: 1,
        correlationId: 'corr-001',
        jobId: 'job-ashby-1',
        status: 'filled',
        filledCount: 3,
        skippedCount: 2,
      },
    });
    expect(JSON.stringify(restarted.acks[0])).not.toContain('Alex Rivera');
    expect(h.sessionStore.size()).toBe(0);
  });

  it('rejects expired payloads past 5-minute TTL and clears storage', async () => {
    const h = makeHarness();
    await h.worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 1, correlationId: 'corr-ttl', jobId: 'job-1', targetUrl: TARGET_URL, basics: validBasics },
      appSender,
    );
    h.setNow(1_000_000 + QUICK_FILL_TTL_MS + 1);
    const claim = await h.worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.CLAIM_PAYLOAD, version: 1, pageUrl: CLEAN_TARGET_URL },
      targetSender,
    );
    expect(claim).toEqual({
      handled: true,
      response: { ok: false, status: 'expired', reason: 'ttl_expired', correlationId: 'corr-ttl', jobId: 'job-1' },
    });
    expect(h.sessionStore.size()).toBe(0);
  });

  it('rejects wrong-tab and wrong-posting claims without leaking payload', async () => {
    const h = makeHarness();
    await h.worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 1, correlationId: 'corr-bind', jobId: 'job-bind', targetUrl: TARGET_URL, basics: validBasics },
      appSender,
    );
    const wrongTab = await h.worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.CLAIM_PAYLOAD, version: 1, pageUrl: CLEAN_TARGET_URL },
      { ...targetSender, tab: { id: 99 } },
    );
    expect(wrongTab).toEqual({ handled: true, response: { ok: false, status: 'no_fields', reason: 'no_staged_record' } });

    const wrongPosting = await h.worker.handleMessage(
      { type: QUICK_FILL_RUNTIME_MSG.CLAIM_PAYLOAD, version: 1, pageUrl: 'https://jobs.ashbyhq.com/acme/99999' },
      targetSender,
    );
    expect(wrongPosting).toEqual({
      handled: true,
      response: { ok: false, status: 'unsupported', reason: 'posting_mismatch', correlationId: 'corr-bind', jobId: 'job-bind' },
    });
  });

  it('rejects untrusted sender, iframe, wrong origin, wrong version, and bloated CV/vault payload', async () => {
    const h = makeHarness();
    const stageMsg = { type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 1, correlationId: 'corr-bad', jobId: 'job-1', targetUrl: TARGET_URL, basics: validBasics };
    expect(((await h.worker.handleMessage(stageMsg, { ...appSender, id: 'other-ext' })).response as QuickFillAckPayload).status).toBe('blocked');
    expect(((await h.worker.handleMessage(stageMsg, { ...appSender, frameId: 2 })).response as QuickFillAckPayload).status).toBe('blocked');
    expect(((await h.worker.handleMessage(stageMsg, { ...appSender, url: 'https://evil.example/studio' })).response as QuickFillAckPayload).status).toBe('blocked');
    expect(await h.worker.handleMessage({ type: QUICK_FILL_RUNTIME_MSG.STAGE, version: 2 }, appSender)).toEqual({
      handled: true,
      response: { ok: false, status: 'error', reason: 'unsupported_version' },
    });

    const withVault = QuickFillStageRequestSchema.safeParse({
      source: 'jobsautopilot-web',
      type: QUICK_FILL_PAGE_MSG.STAGE,
      version: 1,
      correlationId: 'corr-vault',
      jobId: 'job-1',
      targetUrl: TARGET_URL,
      basics: validBasics,
      answerVault: { secret: true },
    });
    expect(withVault.success).toBe(false);

    const jsLink = QuickFillStageRequestSchema.safeParse({
      source: 'jobsautopilot-web',
      type: QUICK_FILL_PAGE_MSG.STAGE,
      version: 1,
      correlationId: 'corr-js',
      jobId: 'job-1',
      targetUrl: TARGET_URL,
      basics: { ...validBasics, portfolioUrl: 'javascript:alert(1)' },
    });
    expect(jsLink.success).toBe(false);
  });
});
