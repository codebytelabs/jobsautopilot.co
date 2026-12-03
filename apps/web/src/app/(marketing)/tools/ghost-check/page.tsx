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
    <div className="min-h-dvh bg-canvas text-ink">
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-6">
        <h1 className="font-serif text-3xl font-medium text-ink">Ghost-job risk</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Transparent wording signals only. We never name-and-shame employers on this public page.
        </p>
        <GhostCheckerWidget />
        <EmailCaptureCta toolName="ghost check" />
      </main>
    </div>
  );
}