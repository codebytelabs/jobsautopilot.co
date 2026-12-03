'use client';

import { useEffect, useState } from 'react';

export type RelaySyncState =
  | { phase: 'idle' }
  | { phase: 'connecting' }
  | { phase: 'synced'; jobIds: readonly string[] }
  | { phase: 'gone' }
  | { phase: 'error'; message: string };

export function useRelaySync(token: string | null): RelaySyncState {
  const [state, setState] = useState<RelaySyncState>({ phase: 'idle' });
  useEffect(() => {
    if (!token) {
      setState({ phase: 'idle' });
      return;
    }
    let cancelled = false;
    setState({ phase: 'connecting' });
    const url = `/api/v1/relay/stream?token=${encodeURIComponent(token)}`;
    fetch(url)
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 410) {
          setState({ phase: 'gone' });
          return;
        }
        if (!response.ok) {
          setState({ phase: 'error', message: 'Relay stream failed.' });
          return;
        }
        const text = await response.text();
        const jobIds = parseSyncPayload(text);
        setState({ phase: 'synced', jobIds });
      })
      .catch(() => {
        if (!cancelled) setState({ phase: 'error', message: 'Relay stream failed.' });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);
  return state;
}

function parseSyncPayload(chunk: string): readonly string[] {
  const dataLine = chunk.split('\n').find((line) => line.startsWith('data: '));
  if (!dataLine) return [];
  try {
    const parsed = JSON.parse(dataLine.slice(6)) as { job_ids?: string[] };
    return parsed.job_ids ?? [];
  } catch {
    return [];
  }
}