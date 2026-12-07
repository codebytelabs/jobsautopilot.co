'use client';

import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';

type EmailCaptureCtaProps = {
  toolName: string;
};

export function EmailCaptureCta({ toolName }: EmailCaptureCtaProps): ReactElement {
  return (
    <aside className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5">
        <h2 className="font-serif text-xl font-medium text-ink">
          Save {toolName} results in JobsAutopilot
        </h2>
        <p className="text-sm text-ink-secondary">
          Import verified facts into your Truth Ledger and track applications with the human submit gate.
        </p>
      </div>
      <Link
        href="/onboarding"
        className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2 text-sm font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
      >
        <span>Start free onboarding</span>
        <ArrowUpRight className="size-4 icon-directional" aria-hidden="true" />
      </Link>
    </aside>
  );
}
