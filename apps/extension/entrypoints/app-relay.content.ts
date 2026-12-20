import { defineContentScript } from 'wxt/utils/define-content-script';
import { isAllowedOrigin } from '../lib/quick-fill-origins';
import {
  QUICK_FILL_PAGE_MSG,
  QUICK_FILL_PROTOCOL_VERSION,
  QUICK_FILL_RUNTIME_MSG,
  QuickFillAckPayloadSchema,
  QuickFillSignOutSchema,
  QuickFillStageRequestSchema,
  QuickFillStatusQuerySchema,
  sanitizeAck,
  type QuickFillAckPayload,
  type QuickFillUiState,
} from '../lib/quick-fill-protocol';
import {
  getAllowedAppOrigins,
  isLoopbackHttpAllowed,
} from '../lib/runtime-origins';

const EXTENSION_VERSION = '0.1.0';
const PING_TYPE = 'JA_EXTENSION_PING';
const PONG_TYPE = 'JA_EXTENSION_PONG';

type ChromeRuntimeLike = {
  sendMessage?: (message: unknown) => Promise<unknown>;
  onMessage?: {
    addListener: (listener: (message: unknown) => void) => void;
  };
};

function getRuntime(): ChromeRuntimeLike | null {
  const api = (globalThis as typeof globalThis & { chrome?: { runtime?: ChromeRuntimeLike } }).chrome;
  return api?.runtime ?? null;
}

function postToAppWindow(payload: unknown): void {
  window.postMessage(payload, window.location.origin);
}

async function handlePing(data: Record<string, unknown>): Promise<void> {
  if (typeof data.nonce !== 'string' || !data.nonce.trim()) return;
  const runtime = getRuntime();
  let status: QuickFillUiState['kind'] = 'unavailable';
  if (runtime?.sendMessage) {
    try {
      const res = (await runtime.sendMessage({
        type: QUICK_FILL_RUNTIME_MSG.QUERY_STATUS,
        version: QUICK_FILL_PROTOCOL_VERSION,
      })) as QuickFillUiState | undefined;
      if (res?.kind) status = res.kind;
    } catch {
      status = 'unavailable';
    }
  }
  postToAppWindow({
    type: PONG_TYPE,
    nonce: data.nonce,
    version: EXTENSION_VERSION,
    hitlEnforced: true,
    supportedAtsCount: 1,
    pilotAdapter: 'ashby',
    status,
  });
}

async function handleStatusQuery(raw: unknown): Promise<void> {
  const parsed = QuickFillStatusQuerySchema.safeParse(raw);
  if (!parsed.success) return;
  const runtime = getRuntime();
  let state: QuickFillUiState = { kind: 'unavailable', label: 'Unavailable', reason: 'runtime_unavailable' };
  if (runtime?.sendMessage) {
    try {
      const res = (await runtime.sendMessage({
        type: QUICK_FILL_RUNTIME_MSG.QUERY_STATUS,
        version: QUICK_FILL_PROTOCOL_VERSION,
        ...(parsed.data.jobId ? { jobId: parsed.data.jobId } : {}),
        ...(parsed.data.targetUrl ? { targetUrl: parsed.data.targetUrl } : {}),
      })) as QuickFillUiState | undefined;
      if (res?.kind) state = res;
    } catch {
      state = { kind: 'unavailable', label: 'Unavailable', reason: 'worker_error' };
    }
  }
  postToAppWindow({
    type: QUICK_FILL_PAGE_MSG.STATUS_RESULT,
    version: QUICK_FILL_PROTOCOL_VERSION,
    nonce: parsed.data.nonce,
    state,
  });
}

function relayStageError(correlationId: string, jobId: string, reason: string): void {
  postToAppWindow(
    sanitizeAck({
      correlationId,
      jobId,
      status: 'error',
      filledCount: 0,
      skippedCount: 0,
      reason,
    }),
  );
}

async function handleStageRequest(raw: unknown): Promise<void> {
  const parsed = QuickFillStageRequestSchema.safeParse(raw);
  if (!parsed.success) return;
  const runtime = getRuntime();
  if (!runtime?.sendMessage) {
    relayStageError(parsed.data.correlationId, parsed.data.jobId, 'runtime_unavailable');
    return;
  }
  try {
    const response = (await runtime.sendMessage({
      type: QUICK_FILL_RUNTIME_MSG.STAGE,
      version: QUICK_FILL_PROTOCOL_VERSION,
      correlationId: parsed.data.correlationId,
      jobId: parsed.data.jobId,
      targetUrl: parsed.data.targetUrl,
      basics: parsed.data.basics,
    })) as Partial<QuickFillAckPayload> | { ok?: boolean } | undefined;
    if (response && 'type' in response && response.type === QUICK_FILL_PAGE_MSG.ACK) {
      const ackParsed = QuickFillAckPayloadSchema.safeParse(response);
      if (ackParsed.success) postToAppWindow(ackParsed.data);
    }
  } catch {
    relayStageError(parsed.data.correlationId, parsed.data.jobId, 'worker_error');
  }
}

async function handleSignOutRequest(raw: unknown): Promise<void> {
  const parsed = QuickFillSignOutSchema.safeParse(raw);
  if (!parsed.success) return;
  const runtime = getRuntime();
  try {
    await runtime?.sendMessage?.({
      type: QUICK_FILL_RUNTIME_MSG.SIGN_OUT,
      version: QUICK_FILL_PROTOCOL_VERSION,
    });
  } catch {
    /* ignore */
  }
}

function installAppRelay(): void {
  const allowedOrigins = getAllowedAppOrigins();
  const allowLoopback = isLoopbackHttpAllowed();
  if (!isAllowedOrigin(window.location.origin, allowedOrigins, allowLoopback)) return;

  window.addEventListener('message', (event: MessageEvent) => {
    if (event.source !== window) return;
    if (event.origin !== window.location.origin) return;
    if (!isAllowedOrigin(event.origin, allowedOrigins, allowLoopback)) return;
    const data = event.data as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return;
    if (data.type === PING_TYPE) {
      void handlePing(data);
    } else if (data.type === QUICK_FILL_PAGE_MSG.STATUS_QUERY) {
      void handleStatusQuery(data);
    } else if (data.type === QUICK_FILL_PAGE_MSG.STAGE) {
      void handleStageRequest(data);
    } else if (data.type === QUICK_FILL_PAGE_MSG.SIGN_OUT) {
      void handleSignOutRequest(data);
    }
  });

  getRuntime()?.onMessage?.addListener((message: unknown) => {
    const msg = message as { type?: unknown; ack?: unknown } | null;
    if (msg?.type !== QUICK_FILL_RUNTIME_MSG.ACK_RELAY) return;
    const parsed = QuickFillAckPayloadSchema.safeParse(msg.ack);
    if (parsed.success) postToAppWindow(parsed.data);
  });
}

export default defineContentScript({
  matches: [
    'https://jobsautopilot.co/*',
    'https://jobsautopilot-iota.vercel.app/*',
  ],
  runAt: 'document_start',
  main() {
    installAppRelay();
  },
});
