import { defineBackground } from 'wxt/utils/define-background';
import { EXTENSION_MSG, sendExtensionMessage } from '../lib/messaging';
import {
  QUICK_FILL_RUNTIME_MSG,
  type QuickFillAckPayload,
} from '../lib/quick-fill-protocol';
import { getChromeSessionStore } from '../lib/quick-fill-session';
import {
  createQuickFillWorker,
  type MessageSenderLike,
} from '../lib/quick-fill-worker';
import {
  applySignedRemoteConfig,
  evaluateRemoteConfigGate,
  type CachedRemoteConfig,
  type RemoteConfigGateResult,
} from '../lib/remote-config';
import {
  getAllowedAppOrigins,
  getAllowedTargetOrigins,
  isLoopbackHttpAllowed,
} from '../lib/runtime-origins';
import { REMOTE_CONFIG_CACHE_KEY, readLocalJson, removeLocalKey, writeLocalJson } from '../lib/storage';

type ChromeApi = {
  runtime?: {
    id?: string;
    onMessage?: {
      addListener: (
        listener: (
          message: unknown,
          sender: MessageSenderLike,
          sendResponse: (response?: unknown) => void,
        ) => boolean | void,
      ) => void;
    };
  };
  tabs?: {
    create?: (props: { url: string; active: boolean }) => Promise<{ id?: number }>;
    sendMessage?: (tabId: number, message: unknown) => Promise<unknown>;
    onRemoved?: { addListener: (listener: (tabId: number) => void) => void };
  };
  sidePanel?: {
    setPanelBehavior?: (opts: { openPanelOnActionClick: boolean }) => Promise<void>;
  };
};

function getChrome(): ChromeApi {
  return (globalThis as typeof globalThis & { chrome?: ChromeApi }).chrome ?? {};
}

async function readConfigGate(adapterId: string, nowMs: number): Promise<RemoteConfigGateResult> {
  const cached = await readLocalJson<CachedRemoteConfig>(REMOTE_CONFIG_CACHE_KEY);
  return evaluateRemoteConfigGate(cached, adapterId, nowMs);
}

async function openTargetTab(url: string): Promise<number | null> {
  const tabs = getChrome().tabs;
  if (!tabs?.create) return null;
  try {
    const created = await tabs.create({ url, active: true });
    return typeof created.id === 'number' ? created.id : null;
  } catch {
    return null;
  }
}

async function sendAckToOriginTab(originTabId: number, ack: QuickFillAckPayload): Promise<void> {
  const tabs = getChrome().tabs;
  if (!tabs?.sendMessage) return;
  try {
    await tabs.sendMessage(originTabId, { type: QUICK_FILL_RUNTIME_MSG.ACK_RELAY, ack });
  } catch {
    /* origin tab may already be closed or navigated away */
  }
}

async function refreshRemoteConfig(
  publicKeyB64: string | undefined,
  clearStaged: () => Promise<number>,
): Promise<void> {
  if (!publicKeyB64 || publicKeyB64.includes('replace_with')) {
    await removeLocalKey(REMOTE_CONFIG_CACHE_KEY);
    await clearStaged();
    return;
  }
  try {
    const baseOrigin = import.meta.env.VITE_JA_WEB_ORIGIN ?? 'https://jobsautopilot.co';
    const res = await fetch(new URL('/api/v1/extension/config', baseOrigin));
    if (!res.ok) return;
    const body = (await res.json()) as { payload_json?: string; ed25519_sig_b64?: string };
    if (!body.payload_json || !body.ed25519_sig_b64) return;
    const applied = await applySignedRemoteConfig(body.payload_json, body.ed25519_sig_b64, publicKeyB64);
    if (!applied.ok) {
      await removeLocalKey(REMOTE_CONFIG_CACHE_KEY);
      await clearStaged();
      return;
    }
    const cached: CachedRemoteConfig = {
      config: applied.config,
      disabled: applied.disabled,
      fetchedAt: Date.now(),
      verified: true,
    };
    await writeLocalJson(REMOTE_CONFIG_CACHE_KEY, cached);
    if (applied.disabled || (applied.config.disabled_adapters ?? []).includes('ashby')) {
      await clearStaged();
    }
    await sendExtensionMessage({ type: EXTENSION_MSG.CONFIG_UPDATED, payload: applied });
  } catch {
    /* fail closed: do not invent a valid config */
  }
}

function wireListeners(pinnedKey: string | undefined): void {
  const chromeApi = getChrome();
  const sessionStore = getChromeSessionStore();
  const worker = sessionStore
    ? createQuickFillWorker({
        runtimeId: chromeApi.runtime?.id ?? '',
        sessionStore,
        allowedAppOrigins: getAllowedAppOrigins(),
        allowedTargetOrigins: getAllowedTargetOrigins(),
        allowLoopbackHttp: isLoopbackHttpAllowed(),
        getConfigGate: readConfigGate,
        openTargetTab,
        sendAckToOriginTab,
      })
    : null;

  chromeApi.runtime?.onMessage?.addListener((message, sender, sendResponse) => {
    const msg = message as { type?: unknown } | null;
    if (msg?.type === EXTENSION_MSG.REFRESH_CONFIG) {
      void refreshRemoteConfig(pinnedKey, () => (worker ? worker.clearOnSignOut() : Promise.resolve(0)));
      sendResponse({ ok: true });
      return false;
    }
    if (!worker) return false;
    if (typeof msg?.type !== 'string' || !msg.type.startsWith('ja/qf/')) return false;
    void worker
      .handleMessage(message, sender)
      .then((res) => sendResponse(res.handled ? res.response : undefined))
      .catch(() => sendResponse({ ok: false, status: 'error', reason: 'worker_error' }));
    return true;
  });

  if (worker) {
    chromeApi.tabs?.onRemoved?.addListener((tabId) => {
      void worker.handleTabClosed(tabId);
    });
  }
}

export default defineBackground(() => {
  const pinnedKey = import.meta.env.VITE_EXTENSION_ED25519_PUBLIC_KEY_B64 as string | undefined;
  wireListeners(pinnedKey);
  const panel = getChrome().sidePanel;
  if (panel?.setPanelBehavior) {
    void panel.setPanelBehavior({ openPanelOnActionClick: true });
  }
});
