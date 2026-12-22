'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';

export function GuestPreviewNotice(): ReactElement | null {
  const entitlement = useOptionalEntitlement();
  if (entitlement?.isAuthenticated) return null;
  return (
    <div
      role="note"
      className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-border bg-amber-tint/50 px-3 py-2 text-xs text-ink"
    >
      <span>
        <strong className="font-semibold text-amber">Closed Beta (preview, no charge):</strong>{' '}
        Guest mode using local browser storage (3 free exports active).
      </span>
      <span className="flex items-center gap-3 font-medium">
        <Link href="/login" className="text-cobalt hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
          Sign in
        </Link>
        <Link href="/pricing" className="text-cobalt hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
          Pricing
        </Link>
      </span>
    </div>
  );
}
