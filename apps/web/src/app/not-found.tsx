import { BrandLogo } from '@ja/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';

function NotFoundActions(): ReactElement {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm font-medium">
      <Link
        href="/"
        className="inline-flex min-h-[42px] items-center rounded-lg bg-cobalt-btn px-4 py-2 text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      >
        Back to Home
      </Link>
      <Link
        href="/#cv-standards"
        className="inline-flex min-h-[42px] items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-ink transition-colors hover:border-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      >
        CV Templates
      </Link>
      <Link
        href="/studio"
        className="inline-flex min-h-[42px] items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-ink transition-colors hover:border-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      >
        Open Studio
      </Link>
      <Link
        href="/pricing"
        className="inline-flex min-h-[42px] items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-ink transition-colors hover:border-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      >
        Pricing
      </Link>
    </div>
  );
}

export default function NotFoundPage(): ReactElement {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-16 text-center text-ink">
      <Link href="/" className="mb-8 inline-flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        <BrandLogo variant="lockup" size="md" showDomain />
      </Link>
      <p className="tabular-telemetry text-xs font-semibold uppercase tracking-wider text-cobalt">
        404 · Page Not Found
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        We could not find that page
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-secondary">
        The link may have moved or no longer exists. Jump back to CV templates, pricing, or your local Studio workspace.
      </p>
      <NotFoundActions />
    </main>
  );
}
