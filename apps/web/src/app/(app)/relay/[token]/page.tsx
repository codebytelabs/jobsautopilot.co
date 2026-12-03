'use client';

import { useParams, useSearchParams, type ReadonlyURLSearchParams } from 'next/navigation';
import { useCallback, useState, type ReactElement } from 'react';
import { RelaySessionBanner } from '../../../../components/apply-relay/relay-session-banner';
import { useRelaySync } from '../../../../hooks/use-relay-sync';

export default function RelayTokenPage(): ReactElement {
  const params = useParams<{ token: string }>();
  const search = useSearchParams();
  const token = typeof params.token === 'string' ? params.token : '';
  const sync = useRelaySync(syncToken(token, search));
  const [consumeNote, setConsumeNote] = useState('');
  const consume = useCallback(() => {
    void postConsume(token, search, setConsumeNote);
  }, [token, search]);
  return (
    <div className="mx-auto max-w-lg space-y-4 p-4 font-serif text-ink">
      <h1 className="text-xl font-medium">Desktop apply relay</h1>
      <p className="text-sm text-ink-secondary">
        Pair this browser with your commute triage session. No submit automation.
      </p>
      <RelaySessionBanner status={bannerStatus(sync, consumeNote)} />
      <button
        type="button"
        className="min-h-12 w-full rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-ink"
        onClick={consume}
      >
        Confirm PKCE handoff
      </button>
      {sync.phase === 'synced' ? (
        <p className="text-sm text-ink">Synced jobs: {sync.jobIds.join(', ')}</p>
      ) : null}
      {consumeNote ? <p className="text-sm text-ink-secondary">{consumeNote}</p> : null}
    </div>
  );
}

function syncToken(token: string, search: ReadonlyURLSearchParams): string | null {
  return search.get('preview') === '1' ? null : token || null;
}

function bannerStatus(
  sync: ReturnType<typeof useRelaySync>,
  consumeNote: string,
): 'active' | 'consumed' | 'expired' {
  if (consumeNote.includes('410') || sync.phase === 'gone') return 'expired';
  if (consumeNote.includes('used')) return 'consumed';
  return 'active';
}

async function postConsume(
  token: string,
  search: ReadonlyURLSearchParams,
  setNote: (value: string) => void,
): Promise<void> {
  const verifier = search.get('code_verifier')?.trim() ?? '';
  if (!token || !verifier) {
    setNote('Missing token or PKCE verifier in the link.');
    return;
  }
  const response = await fetch('/api/v1/relay/sessions/consume', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token, code_verifier: verifier }),
  });
  if (response.status === 410) {
    setNote('HTTP 410 — relay expired or already used.');
    return;
  }
  if (!response.ok) {
    setNote('Could not consume relay session.');
    return;
  }
  setNote('Relay consumed. Open the extension apply session on this machine.');
}