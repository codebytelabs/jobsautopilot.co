import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { EmailCaptureCta } from '../../../../components/lead-magnets/email-capture-cta';
import { GhostCheckerWidget } from '../../../../components/lead-magnets/ghost-checker-widget';

export const metadata: Metadata = {
  title: 'Ghost-job risk checker | JobsAutopilot',
  description: 'Paste a job description for Low, Medium, or High ghost-job risk signals.',
};

export default function GhostCheckPage(): ReactElement {
  return (
    <section className="space-y-6">
      <header className="space-y-2 border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-cobalt-border bg-cobalt-tint px-2.5 py-0.5 text-xs font-medium text-cobalt">
            Wording Signals
          </span>
          <span className="tabular-telemetry text-xs text-ink-tertiary">Ephemeral analysis · No signup</span>
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
          Ghost-job risk
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Transparent wording signals only. We never name-and-shame employers on this public page.
        </p>
      </header>
      <GhostCheckerWidget />
      <EmailCaptureCta toolName="ghost check" />
    </section>
  );
}
