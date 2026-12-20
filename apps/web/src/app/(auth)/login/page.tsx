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

function LoginForm(props: {
  email: string; busy: boolean; enabled: boolean; onEmailChange: (v: string) => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}): ReactElement {
  return (
    <form onSubmit={props.onSubmit} className="mt-5 space-y-3">
      <label htmlFor="login-email" className="block text-start text-xs font-medium text-ink-secondary">Email address</label>
      <input
        id="login-email" type="email" required autoComplete="email" value={props.email} disabled={!props.enabled}
        onChange={(e) => props.onEmailChange(e.target.value)} placeholder="you@domain.com"
        className="h-11 w-full rounded-lg border border-border bg-canvas px-3 text-start text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      />
      <button type="submit" disabled={!props.enabled || props.busy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50">
        <Mail className="size-4 shrink-0" aria-hidden="true" />
        <span>{!props.enabled ? 'Magic Link Opens at Launch' : props.busy ? 'Sending Magic Link...' : 'Send Magic Link'}</span>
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

function AuthFooterLinks({ enabled, googleBusy, signupHref, onGoogle }: { enabled: boolean; googleBusy: boolean; signupHref: string; onGoogle: () => void }): ReactElement {
  return (
    <>
      <div className="my-4 flex items-center gap-3 text-xs text-ink-tertiary">
        <span className="h-px flex-1 bg-border" /><span>or</span><span className="h-px flex-1 bg-border" />
      </div>
      <button type="button" disabled={!enabled || googleBusy} onClick={onGoogle} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50">
        <ShieldCheck className="size-4 shrink-0 text-cobalt" aria-hidden="true" />
        <span>{!enabled ? 'Google Sign-In Opens at Launch' : googleBusy ? 'Connecting to Google...' : 'Continue with Google'}</span>
      </button>
      {enabled ? <div className="mt-4"><LocalWorkspaceCard primary={false} /></div> : null}
      <p className="mt-6 text-center text-xs text-ink-secondary">
        New to JobsAutopilot? <Link href={signupHref} className="font-semibold text-cobalt hover:underline">Create an account</Link>
      </p>
    </>
  );
}

async function runMagicLinkSignIn(email: string, callbackURL: string): Promise<{ status?: string; error?: string }> {
  try {
    const res = await authClient.signIn.magicLink({ email, callbackURL });
    if (res?.error) return { error: extractAuthError(res.error) };
    return { status: `Magic link sent to ${email}. Check your inbox to open ${callbackURL}.` };
  } catch { return { error: PREVIEW_AUTH_MSG }; }
}

async function runGoogleSignIn(callbackURL: string): Promise<string | null> {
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

export default function LoginPage(): ReactElement {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const query = useAuthQuery();

  async function handleMagicLink(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!CLOUD_AUTH_CONFIGURED || !email.trim()) return;
    setBusy(true); setErrorMessage(null); setStatusMessage(null);
    const out = await runMagicLinkSignIn(email.trim(), query.nextPath);
    if (out.error) setErrorMessage(out.error);
    if (out.status) setStatusMessage(out.status);
    setBusy(false);
  }

  async function handleGoogle(): Promise<void> {
    if (!CLOUD_AUTH_CONFIGURED) return;
    setGoogleBusy(true); setErrorMessage(null);
    const err = await runGoogleSignIn(query.nextPath);
    if (err) setErrorMessage(err);
    setGoogleBusy(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <Link href="/studio" className="inline-flex items-center"><BrandLogo variant="lockup" size="md" showDomain /></Link>
        <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">Sign in to your cloud workspace</h1>
        <p className="mt-1.5 text-start text-sm text-ink-secondary">Sync your Base CV, Role Loops, and applications across devices — or keep everything on-device.</p>
        <PreviewAuthBanner enabled={CLOUD_AUTH_CONFIGURED} unlockReason={query.reason === 'unlock-exports'} />
        <AuthFeedback status={statusMessage} error={errorMessage} />
        <LoginForm email={email} busy={busy} enabled={CLOUD_AUTH_CONFIGURED} onEmailChange={setEmail} onSubmit={(e) => void handleMagicLink(e)} />
        <AuthFooterLinks enabled={CLOUD_AUTH_CONFIGURED} googleBusy={googleBusy} signupHref={buildAuthRouteHref('/signup', query.rawNext, query.reason)} onGoogle={() => void handleGoogle()} />
      </div>
    </main>
  );
}
