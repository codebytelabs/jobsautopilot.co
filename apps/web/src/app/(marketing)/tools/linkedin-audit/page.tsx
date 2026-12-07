import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { EmailCaptureCta } from '../../../../components/lead-magnets/email-capture-cta';
import { LinkedinAuditWidget } from '../../../../components/lead-magnets/linkedin-audit-widget';

export const metadata: Metadata = {
  title: 'LinkedIn profile audit | JobsAutopilot',
  description: '14-point LinkedIn profile scorecard from pasted text or PDF extract. Zero scraping.',
};

export default function ProfileAuditPage(): ReactElement {
  return (
    <section className="space-y-6">
      <header className="space-y-2 border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">
            14-Point Rubric
          </span>
          <span className="tabular-telemetry text-xs text-ink-tertiary">Zero scraping · No signup</span>
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
          Profile audit
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Paste profile text or a PDF export. This tool never scrapes LinkedIn or stores your copy.
        </p>
      </header>
      <LinkedinAuditWidget />
      <EmailCaptureCta toolName="profile audit" />
    </section>
  );
}
