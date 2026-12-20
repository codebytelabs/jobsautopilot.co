'use client';

import { BrandLogo } from '@ja/ui';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { authClient } from '../../../lib/auth/client';
import { buildAuthRouteHref, readAuthQueryFromSearch, type AuthQueryState } from '../../../lib/auth/safe-next';

const PREVIEW_AUTH_MSG =
  'Cloud accounts open at public launch — continue in Local Workspace with all 3 free PDF/DOCX exports active.';
const CLOUD_AUTH_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_BETTER_AUTH_URL?.trim());

function extractAuthError(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const msg = String((err as { message?: unknown }).message ?? '').trim();
    if (msg.length > 0 && !/failed to fetch|network|econnrefused|internal/i.test(msg)) return msg;
  }
  return PREVIEW_AUTH_MSG;
}

function AuthFeedback({ status, error }: { status: string | null; error: string | null }): ReactElement | null {
  if (!status && !error) return null;
  if (status) {
    return (
      <div role="status" className="mt-4 rounded-lg border border-emerald/30 bg-emerald-tint px-3.5 py-2.5 text-start text-xs font-medium text-emerald">
        {status}
      </div>
    );
  }
  return (
    <div role="alert" className="mt-4 rounded-lg border border-amber/30 bg-amber-tint px-3.5 py-2.5 text-start text-xs font-medium text-amber">
      {error}
    </div>
  );
}

function LocalWorkspaceCard({ primary }: { primary: boolean }): ReactElement {
  const cls = primary
    ? 'bg-cobalt-btn text-ink-on-cobalt hover:bg-cobalt-hover border-transparent'
    : 'border-cobalt-border bg-cobalt-tint text-cobalt hover:bg-cobalt-tint/80';
  return (
    <Link href="/studio" className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${cls}`}>
      <span>Continue in Local Workspace</span>
      <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
    </Link>
  );
}

function SignupForm(props: {
  fullName: string; email: string; busy: boolean; enabled: boolean;
  onNameChange: (value: string) => void; onEmailChange: (value: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}): ReactElement {
  return (
    <form onSubmit={props.onSubmit} className="mt-5 space-y-3">
      <div>
        <label htmlFor="signup-name" className="block text-start text-xs font-medium text-ink-secondary">Full name (optional)</label>
        <input id="signup-name" type="text" autoComplete="name" value={props.fullName} disabled={!props.enabled} onChange={(e) => props.onNameChange(e.target.value)} placeholder="Your full name" className="mt-1 h-11 w-full rounded-lg border border-border bg-canvas px-3 text-start text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none disabled:cursor-not-allowed disabled:opacity-60" />
      </div>
      <div>
        <label htmlFor="signup-email" className="block text-start text-xs font-medium text-ink-secondary">Work or personal email</label>
        <input id="signup-email" type="email" required autoComplete="email" value={props.email} disabled={!props.enabled} onChange={(e) => props.onEmailChange(e.target.value)} placeholder="you@domain.com" className="mt-1 h-11 w-full rounded-lg border border-border bg-canvas px-3 text-start text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none disabled:cursor-not-allowed disabled:opacity-60" />
      </div>
      <button type="submit" disabled={!props.enabled || props.busy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50">
        <Mail className="size-4 shrink-0" aria-hidden="true" />
        <span>{!props.enabled ? 'Magic Link Opens at Launch' : props.busy ? 'Creating Account...' : 'Continue with Magic Link'}</span>
      </button>
    </form>
  );
}

function PreviewAuthBanner({ enabled, unlockReason }: { enabled: boolean; unlockReason: boolean }): ReactElement | null {
  if (!enabled) {
    return (
      <div role="status" className="mt-4 space-y-3">
        <p className="rounded-lg border border-amber/30 bg-amber-tint px-3.5 py-2.5 text-start text-xs font-medium leading-relaxed text-amber">
          {PREVIEW_AUTH_MSG}
        </p>
        <LocalWorkspaceCard primary />
      </div>
    );
  }
  if (!unlockReason) return null;
  return (
    <div role="status" className="mt-4 rounded-lg border border-cobalt-border bg-cobalt-tint px-3.5 py-2.5 text-start text-xs font-medium text-cobalt">
      Sign in free to unlock your synced cloud workspace — your CV stays saved locally.
    </div>
  );
}

function SignupActions({ enabled, googleBusy, loginHref, onGoogle }: { enabled: boolean; googleBusy: boolean; loginHref: string; onGoogle: () => void }): ReactElement {
  return (
    <>
      <div className="my-4 flex items-center gap-3 text-xs text-ink-tertiary">
        <span className="h-px flex-1 bg-border" /><span>or</span><span className="h-px flex-1 bg-border" />
      </div>
      <button type="button" disabled={!enabled || googleBusy} onClick={onGoogle} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50">
        <ShieldCheck className="size-4 shrink-0 text-cobalt" aria-hidden="true" />
        <span>{!enabled ? 'Google Sign-Up Opens at Launch' : googleBusy ? 'Connecting to Google...' : 'Sign up with Google'}</span>
      </button>
      {enabled ? <div className="mt-4"><LocalWorkspaceCard primary={false} /></div> : null}
      <p className="mt-6 text-center text-xs text-ink-secondary">
        Already have an account? <Link href={loginHref} className="font-semibold text-cobalt hover:underline">Sign in</Link>
      </p>
    </>
  );
}

async function runMagicLinkSignup(email: string, name: string, callbackURL: string): Promise<{ status?: string; error?: string }> {
  try {
    const res = await authClient.signIn.magicLink({ email, ...(name ? { name } : {}), callbackURL });
    if (res?.error) return { error: extractAuthError(res.error) };
    return { status: `Confirmation link sent to ${email}. Open it to launch ${callbackURL}.` };
  } catch { return { error: PREVIEW_AUTH_MSG }; }
}

async function runGoogleSignup(callbackURL: string): Promise<string | null> {
  try {
    const res = await authClient.signIn.social({ provider: 'google', callbackURL });
    return res?.error ? extractAuthError(res.error) : null;
  } catch { return PREVIEW_AUTH_MSG; }
}

function useAuthQuery(): AuthQueryState {
  const [query, setQuery] = useState<AuthQueryState>({ rawNext: null, reason: null, nextPath: '/studio' });
  useEffect(() => { setQuery(readAuthQueryFromSearch(window.location.search)); }, []);
  return query;
}

export default function SignupPage(): ReactElement {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const query = useAuthQuery();

  async function handleSignup(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!CLOUD_AUTH_CONFIGURED || !email.trim()) return;
    setBusy(true); setErrorMessage(null); setStatusMessage(null);
    const out = await runMagicLinkSignup(email.trim(), fullName.trim(), query.nextPath);
    if (out.error) setErrorMessage(out.error);
    if (out.status) setStatusMessage(out.status);
    setBusy(false);
  }

  async function handleGoogle(): Promise<void> {
    if (!CLOUD_AUTH_CONFIGURED) return;
    setGoogleBusy(true); setErrorMessage(null);
    const err = await runGoogleSignup(query.nextPath);
    if (err) setErrorMessage(err);
    setGoogleBusy(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <Link href="/studio" className="inline-flex items-center"><BrandLogo variant="lockup" size="md" showDomain /></Link>
        <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">Create your cloud workspace</h1>
        <p className="mt-1.5 text-start text-sm text-ink-secondary">Fact-locked CV tailoring, multi-loop job discovery, and 1-click cloud sync across devices.</p>
        <PreviewAuthBanner enabled={CLOUD_AUTH_CONFIGURED} unlockReason={query.reason === 'unlock-exports'} />
        <AuthFeedback status={statusMessage} error={errorMessage} />
        <SignupForm fullName={fullName} email={email} busy={busy} enabled={CLOUD_AUTH_CONFIGURED} onNameChange={setFullName} onEmailChange={setEmail} onSubmit={(e) => void handleSignup(e)} />
        <SignupActions enabled={CLOUD_AUTH_CONFIGURED} googleBusy={googleBusy} loginHref={buildAuthRouteHref('/login', query.rawNext, query.reason)} onGoogle={() => void handleGoogle()} />
      </div>
    </main>
  );
}
