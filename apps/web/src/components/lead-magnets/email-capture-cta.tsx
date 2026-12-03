'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';

type EmailCaptureCtaProps = {
  toolName: string;
};

export function EmailCaptureCta({ toolName }: EmailCaptureCtaProps): ReactElement {
  return (
    <aside className="mt-8 rounded-lg border border-border bg-surface p-5">
      <h2 className="text-base font-semibold text-ink">Save {toolName} results in JobsAutopilot</h2>
      <p className="mt-2 text-sm text-ink-secondary">
        Import verified facts into your Truth Ledger and track applications with the human submit gate.
      </p>
      <Link
        href="/onboarding"
        className="mt-4 inline-block rounded-md bg-cobalt px-4 py-2 text-sm font-medium text-surface"
      >
        Start free onboarding
      </Link>
    </aside>
  );
}