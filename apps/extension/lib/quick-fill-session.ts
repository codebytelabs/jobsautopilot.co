import {
  QUICK_FILL_TTL_MS,
  type MinimalCandidateBasics,
} from './quick-fill-protocol';
import { postingUrlsMatch } from './quick-fill-origins';

export const SESSION_KEY_PREFIX = 'ja_qf_session_v1:';
export const PENDING_ACK_KEY_PREFIX = 'ja_qf_ack_v1:';

export interface SessionStorageLike {
  get(keys?: string | string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

export interface StagedQuickFillRecord {
  correlationId: string;
  jobId: string;
  originTabId: number;
  sourceOrigin: string;
  targetTabId: number;
  targetOrigin: string;
  targetPostingUrl: string;
  basics: MinimalCandidateBasics;
  createdAtMs: number;
  expiresAtMs: number;
  consumed: boolean;
}

export interface PendingAckRecord {
  correlationId: string;
  jobId: string;
  originTabId: number;
  targetTabId: number;
  targetOrigin: string;
  targetPostingUrl: string;
  expiresAtMs: number;
}

export type ConsumeResult =
  | { ok: true; record: StagedQuickFillRecord }
  | { ok: false; status: 'no_fields' | 'blocked' | 'unsupported' | 'expired'; reason: string; correlationId?: string; jobId?: string };

export class MemorySessionStore implements SessionStorageLike {
  private readonly data = new Map<string, unknown>();

  async get(keys?: string | string[] | null): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    if (keys === null || keys === undefined) {
      for (const [k, v] of this.data.entries()) out[k] = v;
      return out;
    }
    const list = Array.isArray(keys) ? keys : [keys];
    for (const k of list) {
      if (this.data.has(k)) out[k] = this.data.get(k);
    }
    return out;
  }

  async set(items: Record<string, unknown>): Promise<void> {
    for (const [k, v] of Object.entries(items)) this.data.set(k, v);
  }

  async remove(keys: string | string[]): Promise<void> {
    const list = Array.isArray(keys) ? keys : [keys];
    for (const k of list) this.data.delete(k);
  }

  size(): number {
    return this.data.size;
  }
}

export function getChromeSessionStore(): SessionStorageLike | null {
  const api = (
    globalThis as typeof globalThis & {
      chrome?: { storage?: { session?: SessionStorageLike } };
    }
  ).chrome;
  return api?.storage?.session ?? null;
}

function sessionKeyForTab(tabId: number): string {
  return `${SESSION_KEY_PREFIX}${tabId}`;
}

function pendingAckKeyForTab(tabId: number): string {
  return `${PENDING_ACK_KEY_PREFIX}${tabId}`;
}

export async function stageSessionRecord(
  store: SessionStorageLike,
  input: Omit<StagedQuickFillRecord, 'createdAtMs' | 'expiresAtMs' | 'consumed'>,
  nowMs: number,
  ttlMs = QUICK_FILL_TTL_MS,
): Promise<StagedQuickFillRecord> {
  const record: StagedQuickFillRecord = {
    ...input,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + ttlMs,
    consumed: false,
  };
  await store.set({ [sessionKeyForTab(input.targetTabId)]: record });
  return record;
}

function toPendingAck(raw: StagedQuickFillRecord): PendingAckRecord {
  return {
    correlationId: raw.correlationId,
    jobId: raw.jobId,
    originTabId: raw.originTabId,
    targetTabId: raw.targetTabId,
    targetOrigin: raw.targetOrigin,
    targetPostingUrl: raw.targetPostingUrl,
    expiresAtMs: raw.expiresAtMs,
  };
}

export async function consumeSessionRecordForTab(
  store: SessionStorageLike,
  params: {
    tabId: number;
    pageUrl: string;
    allowedTargetOrigins: readonly string[];
    allowLoopbackHttp: boolean;
    nowMs: number;
  },
): Promise<ConsumeResult> {
  const key = sessionKeyForTab(params.tabId);
  const raw = (await store.get(key))[key] as StagedQuickFillRecord | undefined;
  if (!raw || raw.consumed) {
    return { ok: false, status: 'no_fields', reason: 'no_staged_record' };
  }
  if (params.nowMs > raw.expiresAtMs) {
    await store.remove(key);
    return { ok: false, status: 'expired', reason: 'ttl_expired', correlationId: raw.correlationId, jobId: raw.jobId };
  }
  if (raw.targetTabId !== params.tabId) {
    return { ok: false, status: 'blocked', reason: 'tab_mismatch', correlationId: raw.correlationId, jobId: raw.jobId };
  }
  if (!postingUrlsMatch(raw.targetPostingUrl, params.pageUrl, params.allowedTargetOrigins, params.allowLoopbackHttp)) {
    return { ok: false, status: 'unsupported', reason: 'posting_mismatch', correlationId: raw.correlationId, jobId: raw.jobId };
  }
  await store.remove(key);
  await store.set({ [pendingAckKeyForTab(params.tabId)]: toPendingAck(raw) });
  return { ok: true, record: { ...raw, consumed: true } };
}

export async function peekPendingAckForTab(
  store: SessionStorageLike,
  tabId: number,
): Promise<PendingAckRecord | null> {
  const key = pendingAckKeyForTab(tabId);
  const record = (await store.get(key))[key] as PendingAckRecord | undefined;
  return record ?? null;
}

export async function removePendingAckForTab(
  store: SessionStorageLike,
  tabId: number,
): Promise<void> {
  await store.remove(pendingAckKeyForTab(tabId));
}

export async function clearQuickFillRecordsForTab(
  store: SessionStorageLike,
  tabId: number,
): Promise<{ closedTargets: Array<StagedQuickFillRecord | PendingAckRecord> }> {
  const all = await store.get(null);
  const keysToRemove: string[] = [];
  const closedTargets: Array<StagedQuickFillRecord | PendingAckRecord> = [];
  for (const [key, value] of Object.entries(all)) {
    if (!key.startsWith(SESSION_KEY_PREFIX) && !key.startsWith(PENDING_ACK_KEY_PREFIX)) continue;
    const rec = value as StagedQuickFillRecord | PendingAckRecord;
    if (rec.targetTabId === tabId || rec.originTabId === tabId) {
      keysToRemove.push(key);
      if (rec.targetTabId === tabId) closedTargets.push(rec);
    }
  }
  if (keysToRemove.length > 0) await store.remove(keysToRemove);
  return { closedTargets };
}

export async function clearAllQuickFillRecords(store: SessionStorageLike): Promise<number> {
  const all = await store.get(null);
  const keys = Object.keys(all).filter(
    (k) => k.startsWith(SESSION_KEY_PREFIX) || k.startsWith(PENDING_ACK_KEY_PREFIX),
  );
  if (keys.length > 0) await store.remove(keys);
  return keys.length;
}
