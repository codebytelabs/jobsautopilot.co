'use client';

import { BrandLogo } from '@ja/ui';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent, type ReactElement } from 'react';
import { authClient } from '../../../lib/auth/client';

const OFFLINE_MSG =
  'Cloud auth server is not configured in this preview. Continue in Local Workspace below — zero account required.';

function extractAuthError(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const msg = String((err as { message?: unknown }).message ?? '').trim();
    if (msg.length > 0 && !/failed to fetch|network|econnrefused|internal/i.test(msg)) return msg;
  }
  return OFFLINE_MSG;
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

function SignupForm(props: {
  fullName: string;
  email: string;
  busy: boolean;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}): ReactElement {
  return (
    <form onSubmit={props.onSubmit} className="mt-5 space-y-3">
      <div>
        <label htmlFor="signup-name" className="block text-start text-xs font-medium text-ink-secondary">Full name (optional)</label>
        <input
          id="signup-name" type="text" autoComplete="name" value={props.fullName}
          onChange={(e) => props.onNameChange(e.target.value)} placeholder="Your full name"
          className="mt-1 h-11 w-full rounded-lg border border-border bg-canvas px-3 text-start text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="signup-email" className="block text-start text-xs font-medium text-ink-secondary">Work or personal email</label>
        <input
          id="signup-email" type="email" required autoComplete="email" value={props.email}
          onChange={(e) => props.onEmailChange(e.target.value)} placeholder="you@domain.com"
          className="mt-1 h-11 w-full rounded-lg border border-border bg-canvas px-3 text-start text-sm text-ink placeholder:text-ink-tertiary focus:border-cobalt focus:outline-none"
        />
      </div>
      <button type="submit" disabled={props.busy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2.5 text-sm font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50">
        <Mail className="size-4 shrink-0" aria-hidden="true" />
        <span>{props.busy ? 'Creating Account...' : 'Continue with Magic Link'}</span>
      </button>
    </form>
  );
}

function SignupActions({ googleBusy, onGoogle }: { googleBusy: boolean; onGoogle: () => void }): ReactElement {
  return (
    <>
      <div className="my-4 flex items-center gap-3 text-xs text-ink-tertiary">
        <span className="h-px flex-1 bg-border" /><span>or</span><span className="h-px flex-1 bg-border" />
      </div>
      <button type="button" disabled={googleBusy} onClick={onGoogle} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-canvas disabled:opacity-50">
        <ShieldCheck className="size-4 shrink-0 text-cobalt" aria-hidden="true" />
        <span>{googleBusy ? 'Connecting to Google...' : 'Sign up with Google'}</span>
      </button>
      <div className="mt-4">
        <Link href="/studio" className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-cobalt-border bg-cobalt-tint px-4 py-3 text-start text-sm font-semibold text-cobalt transition-colors hover:bg-cobalt-tint/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
          <span>Continue in Local Workspace</span>
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-6 text-center text-xs text-ink-secondary">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-cobalt hover:underline">Sign in</Link>
      </p>
    </>
  );
}

async function runMagicLinkSignup(email: string, name: string): Promise<{ status?: string; error?: string }> {
  try {
    const res = await authClient.signIn.magicLink({ email, ...(name ? { name } : {}), callbackURL: '/studio' });
    if (res?.error) return { error: extractAuthError(res.error) };
    return { status: `Confirmation link sent to ${email}. Open it to launch /studio.` };
  } catch { return { error: OFFLINE_MSG }; }
}

async function runGoogleSignup(): Promise<string | null> {
  try {
    const res = await authClient.signIn.social({ provider: 'google', callbackURL: '/studio' });
    return res?.error ? extractAuthError(res.error) : null;
  } catch { return OFFLINE_MSG; }
}

export default function SignupPage(): ReactElement {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSignup(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return;
    setBusy(true); setErrorMessage(null); setStatusMessage(null);
    const out = await runMagicLinkSignup(trimmedEmail, fullName.trim());
    if (out.error) setErrorMessage(out.error);
    if (out.status) setStatusMessage(out.status);
    setBusy(false);
  }

  async function handleGoogle(): Promise<void> {
    setGoogleBusy(true); setErrorMessage(null);
    const err = await runGoogleSignup();
    if (err) setErrorMessage(err);
    setGoogleBusy(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <Link href="/studio" className="inline-flex items-center"><BrandLogo variant="lockup" size="md" showDomain /></Link>
        <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">Create your cloud workspace</h1>
        <p className="mt-1.5 text-start text-sm text-ink-secondary">Fact-locked CV tailoring, multi-loop job discovery, and 1-click cloud sync across devices.</p>
        <AuthFeedback status={statusMessage} error={errorMessage} />
        <SignupForm fullName={fullName} email={email} busy={busy} onNameChange={setFullName} onEmailChange={setEmail} onSubmit={(e) => void handleSignup(e)} />
        <SignupActions googleBusy={googleBusy} onGoogle={() => void handleGoogle()} />
      </div>
    </main>
  );
}
