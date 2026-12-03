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
    <div className="min-h-dvh bg-canvas text-ink">
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-6">
        <h1 className="font-serif text-3xl font-medium text-ink">Country CV lint</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Uploads and fields stay in memory for this request only. Nothing is written to disk or the database.
        </p>
        <CvLinterWidget />
        <EmailCaptureCta toolName="CV lint" />
      </main>
    </div>
  );
}