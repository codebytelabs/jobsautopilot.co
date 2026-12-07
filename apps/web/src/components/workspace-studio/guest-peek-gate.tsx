'use client';

import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';

export interface GuestPeekGateProps {
  isGuestPeek: boolean;
  children: ReactNode;
}

function UnlockBanner(): ReactElement {
  return (
    <p className="pointer-events-auto m-4 rounded-xl border border-border-strong bg-surface/95 p-4 text-center shadow-lg backdrop-blur-xs">
      <span className="block text-sm font-semibold text-ink">See every ranked role</span>
      <span className="mt-1 block text-xs text-ink-secondary">
        Create a free account to unlock the full suitability feed, exports, and Quick-Fill packets.
      </span>
      <Link
        href="/onboarding"
        className="mt-3 inline-flex rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
      >
        Start guided setup
      </Link>
    </p>
  );
}

export function GuestPeekGate({ isGuestPeek, children }: GuestPeekGateProps): ReactElement {
  if (!isGuestPeek) {
    return <>{children}</>;
  }
  return (
    <div className="relative">
      <div className="space-y-2 opacity-90">{children}</div>
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end rounded-lg bg-gradient-to-t from-canvas/95 via-canvas/60 to-transparent backdrop-blur-xs">
        <UnlockBanner />
      </div>
    </div>
  );
}