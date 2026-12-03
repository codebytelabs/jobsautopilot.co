export interface ExtensionTokenStore {
  getAccessToken(): Promise<string | null>;
  setAccessToken(token: string | null): Promise<void>;
  getRefreshToken(): Promise<string | null>;
  setRefreshToken(token: string | null): Promise<void>;
  clear(): Promise<void>;
}

export interface ExtensionAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAtMs: number;
}

const VERIFIER_BYTES = 32;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '');
}

export function createVerifier(): string {
  const bytes = new Uint8Array(VERIFIER_BYTES);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export async function pkceChallengeS256(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return bytesToBase64Url(new Uint8Array(digest));
}

export function pkceChallengeMethod(): 'S256' {
  return 'S256';
}

type ChromeStorageArea = {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
};

function sessionArea(): ChromeStorageArea | null {
  const chromeApi = (
    globalThis as typeof globalThis & { chrome?: { storage?: { session?: ChromeStorageArea } } }
  ).chrome;
  return chromeApi?.storage?.session ?? null;
}

function localArea(): ChromeStorageArea | null {
  const chromeApi = (
    globalThis as typeof globalThis & { chrome?: { storage?: { local?: ChromeStorageArea } } }
  ).chrome;
  return chromeApi?.storage?.local ?? null;
}

const ACCESS_KEY = 'ja_access_token';
const REFRESH_KEY = 'ja_refresh_token';

export function createChromeTokenStore(): ExtensionTokenStore | null {
  const session = sessionArea();
  const local = localArea();
  if (!session || !local) return null;
  return {
    async getAccessToken() {
      const data = await session.get(ACCESS_KEY);
      return typeof data[ACCESS_KEY] === 'string' ? data[ACCESS_KEY] : null;
    },
    async setAccessToken(token) {
      if (token === null) await session.remove(ACCESS_KEY);
      else await session.set({ [ACCESS_KEY]: token });
    },
    async getRefreshToken() {
      const data = await local.get(REFRESH_KEY);
      return typeof data[REFRESH_KEY] === 'string' ? data[REFRESH_KEY] : null;
    },
    async setRefreshToken(token) {
      if (token === null) await local.remove(REFRESH_KEY);
      else await local.set({ [REFRESH_KEY]: token });
    },
    async clear() {
      await Promise.all([session.remove(ACCESS_KEY), local.remove(REFRESH_KEY)]);
    },
  };
}

export class MemoryTokenStore implements ExtensionTokenStore {
  private access: string | null = null;
  private refresh: string | null = null;

  getAccessToken(): Promise<string | null> {
    return Promise.resolve(this.access);
  }

  setAccessToken(token: string | null): Promise<void> {
    this.access = token;
    return Promise.resolve();
  }

  getRefreshToken(): Promise<string | null> {
    return Promise.resolve(this.refresh);
  }

  setRefreshToken(token: string | null): Promise<void> {
    this.refresh = token;
    return Promise.resolve();
  }

  clear(): Promise<void> {
    this.access = null;
    this.refresh = null;
    return Promise.resolve();
  }
}