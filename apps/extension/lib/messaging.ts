export const EXTENSION_MSG = {
  REFRESH_CONFIG: 'ja/refresh-config',
  CONFIG_UPDATED: 'ja/config-updated',
  HUD_STATUS: 'ja/hud-status',
} as const;

export type ExtensionMessageType = (typeof EXTENSION_MSG)[keyof typeof EXTENSION_MSG];

export interface ExtensionMessage<TPayload = unknown> {
  type: ExtensionMessageType;
  payload?: TPayload;
}

type Runtime = {
  sendMessage: (message: ExtensionMessage) => Promise<unknown>;
  onMessage: {
    addListener: (listener: (message: ExtensionMessage) => void) => void;
  };
};

function runtimeApi(): Runtime | null {
  const api = (globalThis as typeof globalThis & { chrome?: { runtime?: Runtime } }).chrome;
  return api?.runtime ?? null;
}

export async function sendExtensionMessage<TPayload>(
  message: ExtensionMessage<TPayload>,
): Promise<boolean> {
  const runtime = runtimeApi();
  if (!runtime) return false;
  try {
    await runtime.sendMessage(message);
    return true;
  } catch {
    return false;
  }
}

export function onExtensionMessage(listener: (message: ExtensionMessage) => void): () => void {
  const runtime = runtimeApi();
  if (!runtime) return () => undefined;
  runtime.onMessage.addListener(listener);
  return () => undefined;
}