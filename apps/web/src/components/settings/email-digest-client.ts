import type { FormEvent } from 'react';

export type DigestCadence = 'Daily' | 'Weekly' | 'Off';

export interface TestEmailResult {
  readonly ok: boolean;
  readonly deliveryMode?: 'live' | 'stub';
  readonly recipient?: string | undefined;
  readonly subject?: string | undefined;
  readonly error?: string | undefined;
  readonly authRequired?: boolean;
}

export interface DigestPreviewState {
  readonly ok: true;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly jobsCount: number;
}

export interface DigestFormProps {
  readonly email: string;
  readonly busy: boolean;
  readonly previewBusy: boolean;
  readonly onEmailChange: (value: string) => void;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onPreview: () => void;
}

export const CADENCE_KEY = 'ja_email_digest_cadence_v1';
export const CADENCE_OPTIONS: readonly DigestCadence[] = ['Daily', 'Weekly', 'Off'];
export const AUTH_COPY = 'Sign in required to send a test email to your inbox.';
export const ERR_COPY = 'Could not send test digest.';

export function readStoredCadence(): DigestCadence {
  if (typeof window === 'undefined') return 'Daily';
  try {
    const raw = window.localStorage.getItem(CADENCE_KEY);
    return raw === 'Daily' || raw === 'Weekly' || raw === 'Off' ? raw : 'Daily';
  } catch {
    return 'Daily';
  }
}

export function saveStoredCadence(cadence: DigestCadence): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CADENCE_KEY, cadence);
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

export function extractStringMessage(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.message === 'string' && rec.message.trim()) return rec.message.trim();
  return rec.error !== undefined ? extractStringMessage(rec.error) : null;
}

export function extractErrorMessage(raw: unknown, status: number): string {
  return status === 401 ? AUTH_COPY : (extractStringMessage(raw) ?? ERR_COPY);
}

export async function postTestDigest(email: string): Promise<TestEmailResult> {
  try {
    const res = await fetch('/api/v1/notifications/test-email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (res.status === 401) return { ok: false, authRequired: true, error: AUTH_COPY };
    const data: unknown = await res.json().catch(() => null);
    const rec = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
    if (res.ok && rec.ok !== false) {
      return {
        ok: true,
        deliveryMode: rec.deliveryMode === 'live' ? 'live' : 'stub',
        recipient: typeof rec.recipient === 'string' ? rec.recipient : undefined,
        subject: typeof rec.subject === 'string' ? rec.subject : undefined,
      };
    }
    return { ok: false, authRequired: false, error: extractErrorMessage(rec, res.status) };
  } catch {
    return { ok: false, error: 'Network error while sending test digest.' };
  }
}

export async function fetchDigestPreview(): Promise<{ preview: DigestPreviewState | null; error: string | null }> {
  try {
    const res = await fetch('/api/public/digest-preview', { method: 'GET' });
    const data: unknown = await res.json().catch(() => null);
    const rec = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
    if (!res.ok || rec.ok !== true || typeof rec.html !== 'string') {
      return { preview: null, error: extractStringMessage(rec) ?? 'Could not load live digest preview.' };
    }
    return {
      error: null,
      preview: {
        ok: true,
        subject: typeof rec.subject === 'string' ? rec.subject : 'Live Job Match Digest',
        html: rec.html,
        text: typeof rec.text === 'string' ? rec.text : '',
        jobsCount: typeof rec.jobsCount === 'number' ? rec.jobsCount : 0,
      },
    };
  } catch {
    return { preview: null, error: 'Network error while loading digest preview.' };
  }
}
