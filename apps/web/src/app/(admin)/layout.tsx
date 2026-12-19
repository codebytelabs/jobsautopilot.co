import { BrandLogo } from '@ja/ui';
import { ArrowUpRight, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';
import { requirePlatformAdmin } from '../api/v1/orgs/metrics';

interface AdminLayoutProps {
  children: ReactNode;
}

function AdminGateActions(): ReactElement {
  return (
    <div className="mt-5 flex flex-wrap gap-2.5">
      <Link
        href="/investors"
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
      >
        <span>Investor Overview</span>
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </Link>
      <Link
        href="/studio"
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-border-strong"
      >
        Open CV Studio
      </Link>
    </div>
  );
}

function AdminAccessGate(): ReactElement {
  return (
    <section
      aria-labelledby="admin-gate-title"
      className="mx-auto my-8 max-w-xl rounded-xl border border-border bg-surface p-6 text-start shadow-xs"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-cobalt-border bg-cobalt-tint px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-cobalt">
        <ShieldAlert className="size-3.5" aria-hidden="true" />
        Restricted Console
      </div>
      <h1 id="admin-gate-title" className="mt-4 font-sans text-lg font-semibold tracking-tight text-ink">
        Platform operations access required
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
        The <span className="font-mono text-xs text-ink">/health</span> traction cockpit and{' '}
        <span className="font-mono text-xs text-ink">/kill-switches</span> runtime controls are reserved for
        internal platform operators.
      </p>
      <div className="mt-4 rounded-lg border border-border bg-canvas p-3.5 text-xs text-ink-secondary">
        <p className="font-semibold text-ink">Internal operator configuration</p>
        <p className="mt-1 leading-relaxed">
          Set <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">JA_DEV_PLATFORM_ROLE=platform_admin</code>{' '}
          in your local or internal operator environment. Production admin API endpoints also enforce verified
          operator sessions via <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">PLATFORM_ADMIN_EMAILS</code>.
        </p>
      </div>
      <AdminGateActions />
    </section>
  );
}

function AdminHeader(): ReactElement {
  return (
    <header className="border-b border-border bg-surface px-4 py-4 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BrandLogo variant="mark" size="sm" />
          <p className="text-xs font-medium text-ink-secondary">Platform operations</p>
        </div>
        <Link
          href="/studio"
          className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
        >
          Back to Workspace
        </Link>
      </div>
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
  );
}

export default function AdminLayout({ children }: Readonly<AdminLayoutProps>): ReactElement {
  const allowed = requirePlatformAdmin(process.env.JA_DEV_PLATFORM_ROLE);
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <AdminHeader />
      <div className="px-4 py-6 md:px-8">{allowed ? children : <AdminAccessGate />}</div>
    </div>
  );
}
