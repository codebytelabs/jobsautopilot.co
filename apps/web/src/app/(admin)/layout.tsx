import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';

import { requirePlatformAdmin } from '../api/v1/orgs/metrics';

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: Readonly<AdminLayoutProps>): ReactElement {
  const role = process.env.JA_DEV_PLATFORM_ROLE;
  const allowed = requirePlatformAdmin(role);
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="border-b border-border bg-surface px-4 py-4 md:px-8">
        <p className="text-xs font-medium text-ink-secondary">Platform operations</p>
        <nav aria-label="Admin sections" className="mt-3 flex flex-wrap gap-2">
          <Link href="/health" className="rounded-md px-3 py-2 text-sm text-ink-secondary hover:bg-surface-subtle">
            Health
          </Link>
          <Link
            href="/kill-switches"
            className="rounded-md px-3 py-2 text-sm text-ink-secondary hover:bg-surface-subtle"
          >
            Kill switches
          </Link>
        </nav>
      </header>
      <div className="px-4 py-6 md:px-8">
        {allowed ? children : (
          <p className="text-sm text-ink-secondary">Platform admin role required for this console.</p>
        )}
      </div>
    </div>
  );
}