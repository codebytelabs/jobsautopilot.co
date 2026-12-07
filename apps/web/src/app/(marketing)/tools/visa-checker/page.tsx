import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { EmailCaptureCta } from '../../../../components/lead-magnets/email-capture-cta';
import { VisaCheckerWidget } from '../../../../components/lead-magnets/visa-checker-widget';

export const metadata: Metadata = {
  title: 'Visa sponsor checker | JobsAutopilot',
  description: 'Search official-style sponsor fixtures and SG COMPASS guidance without signup.',
};

export default function VisaCheckerPage(): ReactElement {
  return (
    <section className="space-y-6">
      <header className="space-y-2 border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">
            Fixture Registry
          </span>
          <span className="tabular-telemetry text-xs text-ink-tertiary">Public preview · No signup</span>
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
          Visa sponsor checker
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Offline fixture search for public preview. Includes sanctioned employer warnings and Singapore COMPASS explainer paths.
        </p>
      </header>
      <VisaCheckerWidget />
      <EmailCaptureCta toolName="visa sponsor" />
    </section>
  );
}
