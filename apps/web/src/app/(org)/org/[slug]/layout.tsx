import { BrandLogo } from '@ja/ui';
import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';

interface OrgLayoutProps {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}

export default async function OrgLayout({ children, params }: Readonly<OrgLayoutProps>): Promise<ReactElement> {
  const { slug } = await params;
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="border-b border-border bg-surface px-4 py-4 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandLogo variant="mark" size="sm" />
            <div>
              <p className="text-xs font-medium text-ink-secondary">Institutional console</p>
              <h1 className="font-serif text-xl text-ink">{slug}</h1>
            </div>
          </div>
          <Link href="/studio" className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink">
            Back to Workspace
          </Link>
        </div>
        <nav aria-label="Org sections" className="mt-4 flex flex-wrap gap-2">
          <Link href={`/org/${slug}`} className="rounded-md px-3 py-2 text-sm text-ink-secondary hover:bg-surface-subtle">
            Overview
          </Link>
          <Link href={`/org/${slug}/coach`} className="rounded-md px-3 py-2 text-sm text-ink-secondary hover:bg-surface-subtle">
            Coach grants
          </Link>
        </nav>
      </header>
      <div className="px-4 py-6 md:px-8">{children}</div>
    </div>
  );
}
