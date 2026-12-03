import { EXTENSION_MSG, onExtensionMessage, sendExtensionMessage } from '../lib/messaging';
import { applySignedRemoteConfig } from '../lib/remote-config';
import { REMOTE_CONFIG_CACHE_KEY, writeLocalJson } from '../lib/storage';

export default defineBackground(() => {
  const pinnedKey = import.meta.env.VITE_EXTENSION_ED25519_PUBLIC_KEY_B64 as string | undefined;

  onExtensionMessage((message) => {
    if (message.type === EXTENSION_MSG.REFRESH_CONFIG) {
      void refreshRemoteConfig(pinnedKey);
    }
  });

  const panel = (
    globalThis as typeof globalThis & {
      chrome?: { sidePanel?: { setPanelBehavior: (opts: { openPanelOnActionClick: boolean }) => Promise<void> } };
    }
  ).chrome?.sidePanel;
  if (panel?.setPanelBehavior) {
    void panel.setPanelBehavior({ openPanelOnActionClick: true });
  }
});

async function refreshRemoteConfig(publicKeyB64: string | undefined): Promise<void> {
  if (!publicKeyB64) return;
  try {
    const res = await fetch(new URL('/api/v1/extension/config', import.meta.env.VITE_JA_WEB_ORIGIN ?? 'https://jobsautopilot.co'));
    if (!res.ok) return;
    const body = (await res.json()) as { payload_json?: string; ed25519_sig_b64?: string };
    if (!body.payload_json || !body.ed25519_sig_b64) return;
    const applied = await applySignedRemoteConfig(body.payload_json, body.ed25519_sig_b64, publicKeyB64);
    if (!applied.ok) return;
    await writeLocalJson(REMOTE_CONFIG_CACHE_KEY, {
      config: applied.config,
      disabled: applied.disabled,
      fetchedAt: Date.now(),
    });
    await sendExtensionMessage({ type: EXTENSION_MSG.CONFIG_UPDATED, payload: applied });
  } catch {
    /* fail closed: keep prior cache */
  }
}