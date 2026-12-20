import { defineContentScript } from 'wxt/utils/define-content-script';
import {
  applyAshbyQuickFill,
  trackManualEdits,
  waitForAshbyForm,
} from '../lib/ashby-quick-fill';
import { isAshbyHostname } from '../lib/quick-fill-origins';
import {
  QUICK_FILL_FORM_WAIT_MS,
  QUICK_FILL_PROTOCOL_VERSION,
  QUICK_FILL_RUNTIME_MSG,
  type ClaimPayloadResponse,
  type QuickFillAckStatus,
} from '../lib/quick-fill-protocol';
import {
  getAllowedTargetOrigins,
  isLoopbackHttpAllowed,
} from '../lib/runtime-origins';
import { humanMustSubmit } from '../src/apply-gate';

type ChromeRuntimeLike = {
  sendMessage?: (message: unknown) => Promise<unknown>;
};

const executedUrls = new Set<string>();

function getRuntime(): ChromeRuntimeLike | null {
  const api = (globalThis as typeof globalThis & { chrome?: { runtime?: ChromeRuntimeLike } }).chrome;
  return api?.runtime ?? null;
}

async function reportAck(payload: {
  correlationId: string;
  jobId: string;
  status: QuickFillAckStatus;
  filledCount: number;
  skippedCount: number;
  reason?: string;
}): Promise<void> {
  try {
    await getRuntime()?.sendMessage?.({
      type: QUICK_FILL_RUNTIME_MSG.REPORT_ACK,
      version: QUICK_FILL_PROTOCOL_VERSION,
      ...payload,
    });
  } catch {
    /* worker unavailable; never claim success */
  }
}

function reportEmpty(
  correlationId: string,
  jobId: string,
  status: QuickFillAckStatus,
  reason: string,
): Promise<void> {
  return reportAck({ correlationId, jobId, status, filledCount: 0, skippedCount: 0, reason });
}

async function finishWithClaim(
  claim: ClaimPayloadResponse | undefined,
  ready: { ready: true } | { ready: false; reason: 'captcha' | 'login_wall' | 'form_timeout' },
  dirty: ReadonlySet<Element>,
): Promise<void> {
  if (!claim || !claim.ok) {
    if (claim && !claim.ok && claim.correlationId && claim.jobId) {
      await reportEmpty(claim.correlationId, claim.jobId, claim.status, claim.reason);
    }
    return;
  }
  if (!ready.ready) {
    const status: QuickFillAckStatus = ready.reason === 'form_timeout' ? 'no_fields' : 'blocked';
    await reportEmpty(claim.correlationId, claim.jobId, status, ready.reason);
    return;
  }
  const result = applyAshbyQuickFill(
    { document, getComputedStyle: (node: Element) => globalThis.getComputedStyle(node) },
    claim.basics,
    dirty,
  );
  await reportAck({
    correlationId: claim.correlationId,
    jobId: claim.jobId,
    status: result.status,
    filledCount: result.filledCount,
    skippedCount: result.skippedCount,
    ...(result.reason ? { reason: result.reason } : {}),
  });
}

async function runAshbyQuickFillOnce(): Promise<void> {
  if (!humanMustSubmit()) return;
  const pageUrl = globalThis.location.href;
  if (!isAshbyHostname(pageUrl, getAllowedTargetOrigins(), isLoopbackHttpAllowed())) return;
  if (executedUrls.has(pageUrl)) return;
  executedUrls.add(pageUrl);

  const runtime = getRuntime();
  if (!runtime?.sendMessage) return;

  const tracker = trackManualEdits(document);
  try {
    const ready = await waitForAshbyForm(document, QUICK_FILL_FORM_WAIT_MS);
    const claim = (await runtime.sendMessage({
      type: QUICK_FILL_RUNTIME_MSG.CLAIM_PAYLOAD,
      version: QUICK_FILL_PROTOCOL_VERSION,
      pageUrl,
    })) as ClaimPayloadResponse | undefined;
    await finishWithClaim(claim, ready, tracker.dirty);
  } finally {
    tracker.dispose();
  }
}

export default defineContentScript({
  matches: ['https://jobs.ashbyhq.com/*'],
  runAt: 'document_idle',
  main() {
    void runAshbyQuickFillOnce();
  },
});
