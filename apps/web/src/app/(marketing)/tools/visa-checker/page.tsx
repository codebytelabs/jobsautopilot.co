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
    <div className="min-h-dvh bg-canvas text-ink">
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-6">
        <h1 className="font-serif text-3xl font-medium text-ink">Visa sponsor checker</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Offline fixture search for public preview. Includes sanctioned employer and COMPASS explainer paths.
        </p>
        <VisaCheckerWidget />
        <EmailCaptureCta toolName="visa sponsor" />
      </main>
    </div>
  );
}