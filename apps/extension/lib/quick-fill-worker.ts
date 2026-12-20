import {
  canonicalizePostingUrl,
  extractOriginFromUrl,
} from './quick-fill-origins';
import {
  QUICK_FILL_PROTOCOL_VERSION,
  WorkerClaimMessageSchema,
  WorkerQueryStatusMessageSchema,
  WorkerReportAckMessageSchema,
  WorkerSignOutMessageSchema,
  WorkerStageMessageSchema,
  deriveQuickFillUiState,
  sanitizeAck,
  type ClaimPayloadResponse,
  type QuickFillAckPayload,
  type QuickFillUiState,
} from './quick-fill-protocol';
import {
  clearAllQuickFillRecords,
  clearQuickFillRecordsForTab,
  consumeSessionRecordForTab,
  peekPendingAckForTab,
  removePendingAckForTab,
  stageSessionRecord,
  type SessionStorageLike,
} from './quick-fill-session';
import type { RemoteConfigGateResult } from './remote-config';

export interface MessageSenderLike {
  id?: string;
  url?: string;
  origin?: string;
  frameId?: number;
  tab?: { id?: number; url?: string };
}

export interface QuickFillWorkerDeps {
  runtimeId: string;
  sessionStore: SessionStorageLike;
  allowedAppOrigins: readonly string[];
  allowedTargetOrigins: readonly string[];
  allowLoopbackHttp: boolean;
  getConfigGate: (adapterId: string, nowMs: number) => Promise<RemoteConfigGateResult>;
  openTargetTab: (url: string) => Promise<number | null>;
  sendAckToOriginTab: (originTabId: number, ack: QuickFillAckPayload) => Promise<void>;
  now?: () => number;
}

export type WorkerHandleResult =
  | { handled: false }
  | { handled: true; response: unknown };

function senderOrigin(sender: MessageSenderLike, allowLoopbackHttp: boolean): string | null {
  const raw = sender.url ?? sender.origin ?? sender.tab?.url;
  return extractOriginFromUrl(raw, allowLoopbackHttp);
}

function isValidSenderContext(sender: MessageSenderLike, runtimeId: string): boolean {
  if (!runtimeId || sender.id !== runtimeId) return false;
  if (typeof sender.frameId === 'number' && sender.frameId !== 0) return false;
  return typeof sender.tab?.id === 'number' && sender.tab.id >= 0;
}

function isTrustedAppSender(sender: MessageSenderLike, deps: QuickFillWorkerDeps): { ok: true; tabId: number; origin: string } | { ok: false } {
  if (!isValidSenderContext(sender, deps.runtimeId)) return { ok: false };
  const origin = senderOrigin(sender, deps.allowLoopbackHttp);
  if (!origin || !deps.allowedAppOrigins.includes(origin)) return { ok: false };
  return { ok: true, tabId: sender.tab!.id!, origin };
}

function isTrustedTargetSender(sender: MessageSenderLike, deps: QuickFillWorkerDeps): { ok: true; tabId: number; origin: string } | { ok: false } {
  if (!isValidSenderContext(sender, deps.runtimeId)) return { ok: false };
  const origin = senderOrigin(sender, deps.allowLoopbackHttp);
  if (!origin || !deps.allowedTargetOrigins.includes(origin)) return { ok: false };
  return { ok: true, tabId: sender.tab!.id!, origin };
}

async function handleStage(raw: unknown, sender: MessageSenderLike, deps: QuickFillWorkerDeps): Promise<QuickFillAckPayload | { ok: true; targetTabId: number; correlationId: string; jobId: string }> {
  const parsed = WorkerStageMessageSchema.safeParse(raw);
  if (!parsed.success) {
    return sanitizeAck({ correlationId: 'invalid', jobId: 'invalid', status: 'error', filledCount: 0, skippedCount: 0, reason: 'invalid_schema' });
  }
  const msg = parsed.data;
  const trusted = isTrustedAppSender(sender, deps);
  if (!trusted.ok) {
    return sanitizeAck({ correlationId: msg.correlationId, jobId: msg.jobId, status: 'blocked', filledCount: 0, skippedCount: 0, reason: 'unauthorized_sender' });
  }
  const gate = await deps.getConfigGate('ashby', (deps.now ?? Date.now)());
  if (!gate.ok) {
    return sanitizeAck({ correlationId: msg.correlationId, jobId: msg.jobId, status: 'unsupported', filledCount: 0, skippedCount: 0, reason: gate.reason });
  }
  const canonical = canonicalizePostingUrl(msg.targetUrl, deps.allowedTargetOrigins, deps.allowLoopbackHttp);
  if (!canonical) {
    return sanitizeAck({ correlationId: msg.correlationId, jobId: msg.jobId, status: 'unsupported', filledCount: 0, skippedCount: 0, reason: 'unsupported_target' });
  }
  const targetTabId = await deps.openTargetTab(canonical.canonicalUrl);
  if (typeof targetTabId !== 'number' || targetTabId < 0) {
    return sanitizeAck({ correlationId: msg.correlationId, jobId: msg.jobId, status: 'error', filledCount: 0, skippedCount: 0, reason: 'tab_open_failed' });
  }
  await stageSessionRecord(
    deps.sessionStore,
    {
      correlationId: msg.correlationId,
      jobId: msg.jobId,
      originTabId: trusted.tabId,
      sourceOrigin: trusted.origin,
      targetTabId,
      targetOrigin: canonical.origin,
      targetPostingUrl: canonical.canonicalUrl,
      basics: msg.basics,
    },
    (deps.now ?? Date.now)(),
  );
  return { ok: true, targetTabId, correlationId: msg.correlationId, jobId: msg.jobId };
}

async function handleClaim(raw: unknown, sender: MessageSenderLike, deps: QuickFillWorkerDeps): Promise<ClaimPayloadResponse> {
  const parsed = WorkerClaimMessageSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, status: 'error', reason: 'invalid_schema' };
  const trusted = isTrustedTargetSender(sender, deps);
  if (!trusted.ok) return { ok: false, status: 'blocked', reason: 'unauthorized_sender' };
  const nowMs = (deps.now ?? Date.now)();
  const gate = await deps.getConfigGate('ashby', nowMs);
  if (!gate.ok) {
    await clearQuickFillRecordsForTab(deps.sessionStore, trusted.tabId);
    return { ok: false, status: 'unsupported', reason: gate.reason };
  }
  const result = await consumeSessionRecordForTab(deps.sessionStore, {
    tabId: trusted.tabId,
    pageUrl: parsed.data.pageUrl,
    allowedTargetOrigins: deps.allowedTargetOrigins,
    allowLoopbackHttp: deps.allowLoopbackHttp,
    nowMs,
  });
  if (!result.ok) {
    return {
      ok: false,
      status: result.status,
      reason: result.reason,
      ...(result.correlationId ? { correlationId: result.correlationId } : {}),
      ...(result.jobId ? { jobId: result.jobId } : {}),
    };
  }
  return {
    ok: true,
    correlationId: result.record.correlationId,
    jobId: result.record.jobId,
    basics: result.record.basics,
  };
}

async function handleReportAck(raw: unknown, sender: MessageSenderLike, deps: QuickFillWorkerDeps): Promise<{ ok: boolean; reason?: string }> {
  const parsed = WorkerReportAckMessageSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: 'invalid_schema' };
  const trusted = isTrustedTargetSender(sender, deps);
  if (!trusted.ok) return { ok: false, reason: 'unauthorized_sender' };
  const pending = await peekPendingAckForTab(deps.sessionStore, trusted.tabId);
  if (!pending) return { ok: false, reason: 'no_pending_ack' };
  if (
    pending.correlationId !== parsed.data.correlationId ||
    pending.jobId !== parsed.data.jobId ||
    pending.targetOrigin !== trusted.origin
  ) {
    return { ok: false, reason: 'ack_binding_mismatch' };
  }
  await removePendingAckForTab(deps.sessionStore, trusted.tabId);
  const nowMs = (deps.now ?? Date.now)();
  const status = nowMs > pending.expiresAtMs ? 'expired' : parsed.data.status;
  const ack = sanitizeAck({
    correlationId: pending.correlationId,
    jobId: pending.jobId,
    status,
    filledCount: status === 'expired' ? 0 : parsed.data.filledCount,
    skippedCount: parsed.data.skippedCount,
    reason: status === 'expired' ? 'ttl_expired' : parsed.data.reason,
  });
  await deps.sendAckToOriginTab(pending.originTabId, ack);
  return { ok: true };
}

async function handleQueryStatus(raw: unknown, sender: MessageSenderLike, deps: QuickFillWorkerDeps): Promise<QuickFillUiState> {
  const parsed = WorkerQueryStatusMessageSchema.safeParse(raw);
  if (!parsed.success || !isTrustedAppSender(sender, deps).ok) {
    return deriveQuickFillUiState({ installed: true, configOk: false, configReason: 'unauthorized_sender', targetSupported: false });
  }
  const gate = await deps.getConfigGate('ashby', (deps.now ?? Date.now)());
  const canonical = parsed.data.targetUrl
    ? canonicalizePostingUrl(parsed.data.targetUrl, deps.allowedTargetOrigins, deps.allowLoopbackHttp)
    : null;
  return deriveQuickFillUiState({
    installed: true,
    configOk: gate.ok,
    configReason: gate.ok ? undefined : gate.reason,
    targetSupported: canonical !== null,
    targetReason: canonical ? undefined : 'unsupported_target',
    jobId: parsed.data.jobId,
  });
}

async function handleSignOut(sender: MessageSenderLike, deps: QuickFillWorkerDeps): Promise<{ ok: boolean; cleared?: number }> {
  if (!isTrustedAppSender(sender, deps).ok) return { ok: false };
  const cleared = await clearAllQuickFillRecords(deps.sessionStore);
  return { ok: true, cleared };
}

async function dispatchWorkerMessage(
  message: unknown,
  sender: MessageSenderLike,
  deps: QuickFillWorkerDeps,
): Promise<WorkerHandleResult> {
  if (!message || typeof message !== 'object') return { handled: false };
  const msg = message as { type?: unknown; version?: unknown };
  if (typeof msg.type !== 'string' || !msg.type.startsWith('ja/qf/')) return { handled: false };
  if (msg.version !== QUICK_FILL_PROTOCOL_VERSION) {
    return { handled: true, response: { ok: false, status: 'error', reason: 'unsupported_version' } };
  }
  if (msg.type === 'ja/qf/stage') return { handled: true, response: await handleStage(message, sender, deps) };
  if (msg.type === 'ja/qf/claim-payload') return { handled: true, response: await handleClaim(message, sender, deps) };
  if (msg.type === 'ja/qf/report-ack') return { handled: true, response: await handleReportAck(message, sender, deps) };
  if (msg.type === 'ja/qf/query-status') return { handled: true, response: await handleQueryStatus(message, sender, deps) };
  if (msg.type === 'ja/qf/sign-out') {
    const parsed = WorkerSignOutMessageSchema.safeParse(message);
    if (!parsed.success) return { handled: true, response: { ok: false, reason: 'invalid_schema' } };
    return { handled: true, response: await handleSignOut(sender, deps) };
  }
  return { handled: false };
}

async function notifyClosedTabTargets(tabId: number, deps: QuickFillWorkerDeps): Promise<void> {
  const { closedTargets } = await clearQuickFillRecordsForTab(deps.sessionStore, tabId);
  const nowMs = (deps.now ?? Date.now)();
  for (const rec of closedTargets) {
    const expired = nowMs > rec.expiresAtMs;
    await deps.sendAckToOriginTab(
      rec.originTabId,
      sanitizeAck({
        correlationId: rec.correlationId,
        jobId: rec.jobId,
        status: expired ? 'expired' : 'error',
        filledCount: 0,
        skippedCount: 0,
        reason: expired ? 'ttl_expired' : 'tab_closed',
      }),
    );
  }
}

export function createQuickFillWorker(deps: QuickFillWorkerDeps): {
  handleMessage: (message: unknown, sender: MessageSenderLike) => Promise<WorkerHandleResult>;
  handleTabClosed: (tabId: number) => Promise<void>;
  clearOnSignOut: () => Promise<number>;
} {
  return {
    handleMessage: (message, sender) => dispatchWorkerMessage(message, sender, deps),
    handleTabClosed: (tabId) => notifyClosedTabTargets(tabId, deps),
    clearOnSignOut: () => clearAllQuickFillRecords(deps.sessionStore),
  };
}
