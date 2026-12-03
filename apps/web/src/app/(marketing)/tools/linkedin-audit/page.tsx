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
    <div className="min-h-dvh bg-canvas text-ink">
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-6">
        <h1 className="font-serif text-3xl font-medium text-ink">Profile audit</h1>
        <p className="mt-2 text-sm text-ink-secondary">Paste a profile. This tool does not scrape LinkedIn.</p>
        <LinkedinAuditWidget />
        <EmailCaptureCta toolName="profile audit" />
      </main>
    </div>
  );
}