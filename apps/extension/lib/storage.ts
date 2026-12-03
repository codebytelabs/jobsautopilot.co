type StorageArea = {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(key: string): Promise<void>;
};

function chromeLocal(): StorageArea | null {
  const api = (
    globalThis as typeof globalThis & {
      chrome?: { storage?: { local?: StorageArea } };
    }
  ).chrome;
  return api?.storage?.local ?? null;
}

export async function readLocalJson<T>(key: string): Promise<T | null> {
  const area = chromeLocal();
  if (!area) return null;
  const data = await area.get(key);
  const value = data[key];
  return value === undefined ? null : (value as T);
}

export async function writeLocalJson(key: string, value: unknown): Promise<boolean> {
  const area = chromeLocal();
  if (!area) return false;
  await area.set({ [key]: value });
  return true;
}

export async function removeLocalKey(key: string): Promise<boolean> {
  const area = chromeLocal();
  if (!area) return false;
  await area.remove(key);
  return true;
}

export const REMOTE_CONFIG_CACHE_KEY = 'ja_remote_config_v1';