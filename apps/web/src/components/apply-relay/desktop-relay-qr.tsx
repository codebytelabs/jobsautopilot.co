'use client';

import type { ReactElement } from 'react';

export function DesktopRelayQr(props: {
  relayPath: string;
  expiresAt: Date;
}): ReactElement {
  const absolute =
    typeof window !== 'undefined' ? `${window.location.origin}${props.relayPath}` : props.relayPath;
  return (
    <div className="rounded-lg border border-border bg-surface p-4 font-serif text-ink">
      <p className="text-sm font-medium">Desktop apply relay</p>
      <p className="mt-2 break-all text-sm text-ink-secondary">{absolute}</p>
      <p className="mt-2 text-xs text-ink-tertiary">
        Expires {props.expiresAt.toLocaleTimeString()} (single use, 15 minutes)
      </p>
    </div>
  );
}