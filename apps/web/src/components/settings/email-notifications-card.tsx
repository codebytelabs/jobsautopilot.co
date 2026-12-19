'use client';

import { Bell, CheckCircle2, Mail, Send } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactElement } from 'react';

type DigestCadence = 'Daily' | 'Weekly' | 'Off';

interface TestEmailResult {
  readonly ok: boolean;
  readonly deliveryMode?: 'live' | 'stub';
  readonly recipient?: string;
  readonly subject?: string;
  readonly error?: string;
  readonly authRequired?: boolean;
}

const CADENCE_STORAGE_KEY = 'ja_email_digest_cadence_v1';
const CADENCE_OPTIONS: readonly DigestCadence[] = ['Daily', 'Weekly', 'Off'];

function readStoredCadence(): DigestCadence {
  if (typeof window === 'undefined') return 'Daily';
  try {
    const raw = window.localStorage.getItem(CADENCE_STORAGE_KEY);
    return raw === 'Daily' || raw === 'Weekly' || raw === 'Off' ? raw : 'Daily';
  } catch {
    return 'Daily';
  }
}

function saveStoredCadence(cadence: DigestCadence): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CADENCE_STORAGE_KEY, cadence);
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

function CadenceSelector({
  cadence,
  onSelect,
}: {
  cadence: DigestCadence;
  onSelect: (next: DigestCadence) => void;
}): ReactElement {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-ink-secondary">Match Digest Cadence</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Digest cadence">
        {CADENCE_OPTIONS.map((option) => {
          const active = cadence === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(option)}
              className={
                active
                  ? 'rounded-lg border border-cobalt bg-cobalt-tint px-3 py-1.5 text-xs font-semibold text-cobalt transition-colors'
                  : 'rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-border-strong hover:text-ink'
              }
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function extractErrorMessage(raw: unknown, status: number): string {
  if (status === 401) return 'Sign in to send a test job-match digest to your inbox.';
  if (typeof raw === 'string' && raw.trim()) return raw;
  if (raw && typeof raw === 'object' && 'message' in raw) {
    const msg = (raw as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return 'Could not send test digest.';
}

function DeliveryStatusNotice({ result }: { result: TestEmailResult | null }): ReactElement | null {
  if (!result) return null;
  if (!result.ok) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-crimson/40 bg-canvas px-3 py-2 text-xs text-crimson">
        <span>{result.error ?? 'Could not send test digest.'}</span>
        {result.authRequired ? (
          <Link href="/login?next=/settings" className="font-semibold text-cobalt underline underline-offset-2 hover:opacity-80">
            Sign in →
          </Link>
        ) : null}
      </div>
    );
  }
  const message =
    result.deliveryMode === 'live'
      ? `Delivered via Resend to ${result.recipient ?? 'your inbox'}.`
      : 'Previewed locally — add RESEND_API_KEY in Vercel for live inbox delivery.';
  return (
    <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald/40 bg-emerald-tint px-3 py-2 text-xs text-emerald">
      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-semibold">{message}</p>
        {result.subject ? <p className="text-[11px] opacity-90">Subject: {result.subject}</p> : null}
      </div>
    </div>
  );
}

async function postTestDigest(email: string): Promise<TestEmailResult> {
  try {
    const response = await fetch('/api/v1/notifications/test-email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = (await response.json()) as Record<string, unknown>;
    if (response.ok) return data as unknown as TestEmailResult;
    return {
      ok: false,
      authRequired: response.status === 401,
      error: extractErrorMessage(data.error, response.status),
    };
  } catch {
    return { ok: false, error: 'Network error while sending test digest.' };
  }
}

function DigestCardHeader({ cadence }: { cadence: DigestCadence }): ReactElement {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-cobalt" aria-hidden="true" />
          <h2 className="font-sans text-base font-semibold text-ink">Job Match Email Digests</h2>
        </div>
        <p className="text-xs text-ink-secondary">
          Receive curated fresh employer matches with one-click CV Studio links, and verify inbox delivery anytime.
        </p>
      </div>
      <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
        {cadence}
      </span>
    </div>
  );
}

function DigestTestForm({
  email,
  busy,
  onEmailChange,
  onSubmit,
}: {
  email: string;
  busy: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}): ReactElement {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <label className="flex-1 space-y-1 text-xs font-medium text-ink-secondary">
        <span className="inline-flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Inbox Email for Test Digest</span>
        </span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink"
        />
      </label>
      <button
        type="submit"
        disabled={busy || !email.trim()}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover disabled:opacity-50"
      >
        <Send className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{busy ? 'Sending...' : 'Send Test Digest'}</span>
      </button>
    </form>
  );
}

export function EmailNotificationsCard(): ReactElement {
  const [cadence, setCadence] = useState<DigestCadence>('Daily');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TestEmailResult | null>(null);

  useEffect(() => {
    setCadence(readStoredCadence());
  }, []);

  function handleCadenceChange(next: DigestCadence): void {
    setCadence(next);
    saveStoredCadence(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setBusy(true);
    setResult(null);
    const outcome = await postTestDigest(trimmed);
    setResult(outcome);
    setBusy(false);
  }

  return (
    <section aria-label="Email Digest Notifications" className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <DigestCardHeader cadence={cadence} />
      <CadenceSelector cadence={cadence} onSelect={handleCadenceChange} />
      <DigestTestForm email={email} busy={busy} onEmailChange={setEmail} onSubmit={handleSubmit} />
      <DeliveryStatusNotice result={result} />
    </section>
  );
}
