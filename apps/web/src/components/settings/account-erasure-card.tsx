'use client';

import { Trash2 } from 'lucide-react';
import { type FormEvent, useState, type ReactElement } from 'react';

const PURGE_CONFIRM = 'DELETE_MY_ACCOUNT';

function ErasureFormFields({
  email,
  confirm,
  onEmailChange,
  onConfirmChange,
}: {
  email: string;
  confirm: string;
  onEmailChange: (value: string) => void;
  onConfirmChange: (value: string) => void;
}): ReactElement {
  return (
    <>
      <label className="block space-y-1 text-xs font-medium text-ink-secondary">
        <span>Account email</span>
        <input type="email" required value={email} onChange={(e) => onEmailChange(e.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink" />
      </label>
      <label className="block space-y-1 text-xs font-medium text-ink-secondary">
        <span>Confirmation phrase</span>
        <input type="text" required autoComplete="off" value={confirm} onChange={(e) => onConfirmChange(e.target.value)} placeholder={PURGE_CONFIRM} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink" />
      </label>
    </>
  );
}

async function submitPurgeRequest(email: string, confirm: string): Promise<string> {
  const response = await fetch('/api/v1/privacy/purge', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, confirm }),
  });
  const body = (await response.json()) as { status?: string; error?: { message: string } };
  if (!response.ok) return body.error?.message ?? 'Erasure request rejected.';
  return body.status === 'planned' ? 'Erasure plan accepted. Execution runs on the server worker.' : 'Erasure request recorded.';
}

export function AccountErasureCard(): ReactElement {
  const [email, setEmail] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  async function onPurgeSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setStatus(null);
    setStatus(await submitPurgeRequest(email, confirm));
  }

  return (
    <section aria-label="Account Privacy & Erasure" className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center gap-2">
        <Trash2 className="h-4 w-4 text-crimson" aria-hidden="true" />
        <h2 className="font-sans text-base font-semibold text-ink">Delete account and personal data</h2>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
        Complete erasure permanently removes your Base CV, Role Loops, application records, and stored files, leaving only
        an anonymized compliance receipt. Type <bdi dir="ltr" className="font-mono font-semibold text-ink">{PURGE_CONFIRM}</bdi>{' '}
        to request erasure under GDPR Art. 17, Singapore PDPA, and India DPDP rules.
      </p>
      <form className="mt-4 space-y-3.5" onSubmit={onPurgeSubmit}>
        <ErasureFormFields email={email} confirm={confirm} onEmailChange={setEmail} onConfirmChange={setConfirm} />
        <button type="submit" className="rounded-lg bg-crimson px-4 py-2 text-xs font-semibold text-surface hover:opacity-90">
          Request account erasure
        </button>
      </form>
      {status ? <p className="mt-3 text-xs text-ink-secondary">{status}</p> : null}
    </section>
  );
}
