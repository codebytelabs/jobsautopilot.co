import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { CvLinterWidget } from '../../../../components/lead-magnets/cv-linter-widget';
import { EmailCaptureCta } from '../../../../components/lead-magnets/email-capture-cta';

export const metadata: Metadata = {
  title: 'Country CV lint | JobsAutopilot',
  description: 'Ephemeral in-memory CV lint across eight country packs with zero storage.',
};

export default function CvLintPage(): ReactElement {
  return (
    <section className="space-y-6">
      <header className="space-y-2 border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">
            8 Country Packs
          </span>
          <span className="tabular-telemetry text-xs text-ink-tertiary">Zero storage · In-memory</span>
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
          Country CV lint
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Uploads and fields stay in memory for this request only. Nothing is written to disk or the database.
        </p>
      </header>
      <CvLinterWidget />
      <EmailCaptureCta toolName="CV lint" />
    </section>
  );
}
