'use client';

import { Bell, CheckCircle2, Eye, Mail, Send, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

type DigestCadence = 'Daily' | 'Weekly' | 'Off';

interface TestEmailResult {
  readonly ok: boolean;
  readonly deliveryMode?: 'live' | 'stub';
  readonly recipient?: string | undefined;
  readonly subject?: string | undefined;
  readonly error?: string | undefined;
  readonly authRequired?: boolean;
}

interface DigestPreviewState {
  readonly ok: true;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly jobsCount: number;
}

interface DigestFormProps {
  readonly email: string;
  readonly busy: boolean;
  readonly previewBusy: boolean;
  readonly onEmailChange: (value: string) => void;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onPreview: () => void;
}

const CADENCE_KEY = 'ja_email_digest_cadence_v1';
const CADENCE_OPTIONS: readonly DigestCadence[] = ['Daily', 'Weekly', 'Off'];
const AUTH_COPY = 'Sign in required to send a test email to your inbox.';
const ERR_COPY = 'Could not send test digest.';

function readStoredCadence(): DigestCadence {
  if (typeof window === 'undefined') return 'Daily';
  try {
    const raw = window.localStorage.getItem(CADENCE_KEY);
    return raw === 'Daily' || raw === 'Weekly' || raw === 'Off' ? raw : 'Daily';
  } catch {
    return 'Daily';
  }
}

function saveStoredCadence(cadence: DigestCadence): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CADENCE_KEY, cadence);
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

function extractStringMessage(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.message === 'string' && rec.message.trim()) return rec.message.trim();
  return rec.error !== undefined ? extractStringMessage(rec.error) : null;
}

function extractErrorMessage(raw: unknown, status: number): string {
  return status === 401 ? AUTH_COPY : (extractStringMessage(raw) ?? ERR_COPY);
}

async function postTestDigest(email: string): Promise<TestEmailResult> {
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

async function fetchDigestPreview(): Promise<{ preview: DigestPreviewState | null; error: string | null }> {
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

function CadenceSelector({
  cadence,
  onSelect,
}: {
  cadence: DigestCadence;
  onSelect: (next: DigestCadence) => void;
}): ReactElement {
  const cls = (active: boolean): string =>
    active
      ? 'rounded-lg border border-cobalt bg-cobalt-tint px-3 py-1.5 text-xs font-semibold text-cobalt transition-colors'
      : 'rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-border-strong hover:text-ink';
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-ink-secondary">Match Digest Cadence</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Digest cadence">
        {CADENCE_OPTIONS.map((opt) => (
          <button key={opt} type="button" aria-pressed={cadence === opt} onClick={() => onSelect(opt)} className={cls(cadence === opt)}>
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function DeliveryStatusNotice({ result }: { result: TestEmailResult | null }): ReactElement | null {
  if (!result) return null;
  if (!result.ok) {
    const safeError = typeof result.error === 'string' && result.error.trim() ? result.error : ERR_COPY;
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-crimson/40 bg-canvas px-3 py-2 text-xs text-crimson">
        <span>{safeError}</span>
        {result.authRequired ? (
          <Link href="/login" className="font-semibold text-cobalt underline underline-offset-2 hover:opacity-80">
            Sign in →
          </Link>
        ) : null}
      </div>
    );
  }
  const msg = result.deliveryMode === 'live'
    ? `Delivered via Resend to ${result.recipient ?? 'your inbox'}.`
    : 'Previewed locally — add RESEND_API_KEY in Vercel for live inbox delivery.';
  return (
    <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald/40 bg-emerald-tint px-3 py-2 text-xs text-emerald">
      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-semibold">{msg}</p>
        {result.subject ? <p className="text-[11px] opacity-90">Subject: {result.subject}</p> : null}
      </div>
    </div>
  );
}

function DigestPreviewPanel({
  preview,
  error,
  onClose,
}: {
  preview: DigestPreviewState | null;
  error: string | null;
  onClose: () => void;
}): ReactElement | null {
  if (error) {
    return <div role="alert" className="rounded-lg border border-crimson/40 bg-canvas px-3 py-2 text-xs text-crimson">{error}</div>;
  }
  if (!preview) return null;
  const roleLabel = preview.jobsCount === 1 ? 'role' : 'roles';
  return (
    <div className="space-y-2 rounded-xl border border-border bg-canvas p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-ink">{preview.subject}</p>
          <p className="text-[11px] text-ink-secondary">Live guest preview · {preview.jobsCount} {roleLabel} · No email sent</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close digest preview" className="rounded-md border border-border p-1 text-ink-secondary hover:text-ink">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <iframe sandbox="" srcDoc={preview.html} title="Live job match digest preview" className="h-[420px] w-full rounded-lg border border-border bg-white" />
    </div>
  );
}

function DigestTestForm(props: DigestFormProps): ReactElement {
  return (
    <form onSubmit={props.onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <label className="flex-1 space-y-1 text-xs font-medium text-ink-secondary">
        <span className="inline-flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Inbox Email for Test Digest</span>
        </span>
        <input
          type="email"
          required
          value={props.email}
          onChange={(e) => props.onEmailChange(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={props.onPreview} disabled={props.previewBusy} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas px-3.5 py-2 text-xs font-semibold text-ink hover:border-border-strong disabled:opacity-50">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{props.previewBusy ? 'Loading...' : 'Preview Live Digest'}</span>
        </button>
        <button type="submit" disabled={props.busy || !props.email.trim()} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover disabled:opacity-50">
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{props.busy ? 'Sending...' : 'Send Test Digest'}</span>
        </button>
      </div>
    </form>
  );
}

function useOptionalBaseCvEmail(): string {
  try {
    return (useAutopilot().state.baseCv.email ?? '').trim();
  } catch {
    return '';
  }
}

function useEmailDigestController() {
  const baseCvEmail = useOptionalBaseCvEmail();
  const [cadence, setCadence] = useState<DigestCadence>('Daily');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [result, setResult] = useState<TestEmailResult | null>(null);
  const [preview, setPreview] = useState<DigestPreviewState | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => setCadence(readStoredCadence()), []);
  const displayEmail = emailTouched ? email : (email || baseCvEmail);
  const handleEmailChange = (value: string): void => { setEmailTouched(true); setEmail(value); };
  const handleCadence = (next: DigestCadence): void => { setCadence(next); saveStoredCadence(next); };
  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!displayEmail.trim()) return;
    setBusy(true); setResult(null);
    setResult(await postTestDigest(displayEmail.trim()));
    setBusy(false);
  };
  const handlePreview = async (): Promise<void> => {
    setPreviewBusy(true); setPreviewError(null);
    const loaded = await fetchDigestPreview();
    setPreview(loaded.preview); setPreviewError(loaded.error); setPreviewBusy(false);
  };
  return { cadence, displayEmail, busy, previewBusy, result, preview, previewError, setPreview, handleEmailChange, handleCadence, handleSubmit, handlePreview };
}

export function EmailNotificationsCard(): ReactElement {
  const ctl = useEmailDigestController();
  return (
    <section aria-label="Email Digest Notifications" className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <DigestCardHeader cadence={ctl.cadence} />
      <CadenceSelector cadence={ctl.cadence} onSelect={ctl.handleCadence} />
      <DigestTestForm email={ctl.displayEmail} busy={ctl.busy} previewBusy={ctl.previewBusy} onEmailChange={ctl.handleEmailChange} onSubmit={ctl.handleSubmit} onPreview={() => void ctl.handlePreview()} />
      <DeliveryStatusNotice result={ctl.result} />
      <DigestPreviewPanel preview={ctl.preview} error={ctl.previewError} onClose={() => ctl.setPreview(null)} />
    </section>
  );
}
