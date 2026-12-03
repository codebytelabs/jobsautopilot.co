import type { ReactElement } from 'react';

export default function AdminHealthPage(): ReactElement {
  return (
    <main className="max-w-3xl space-y-4">
      <h1 className="text-lg font-medium text-ink">Source and adapter health</h1>
      <p className="text-sm text-ink-secondary">
        Tier-1 ATS pollers, sponsor ETL freshness, and rolling adapter success rates. Use this view for SLO review only.
      </p>
      <p className="rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm text-ink-secondary">
        Detailed metrics load from <code className="text-ink">GET /api/v1/admin/health</code> when your session carries a
        platform admin role.
      </p>
    </main>
  );
}