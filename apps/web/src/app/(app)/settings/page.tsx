import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { AccountErasureCard } from '../../../components/settings/account-erasure-card';
import { AutopilotGuardrailsCard } from '../../../components/settings/autopilot-guardrails-card';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Settings & Safety Guardrails',
  description:
    'Configure daily Autopilot limits, dream-role score thresholds, blocked employers, and one-click privacy account erasure controls.',
  path: '/settings',
  noIndex: true,
});

export default function SettingsPage(): ReactElement {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">Settings &amp; Safety Guardrails</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Configure daily Autopilot limits, dream-role thresholds, blocked employers, and privacy erasure controls.
        </p>
      </header>
      <AutopilotGuardrailsCard />
      <AccountErasureCard />
    </div>
  );
}
