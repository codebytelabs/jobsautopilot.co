import type { ReactElement } from 'react';
import { AccountErasureCard } from '../../../components/settings/account-erasure-card';
import { AutopilotGuardrailsCard } from '../../../components/settings/autopilot-guardrails-card';

export default function SettingsPage(): ReactElement {
  return (
    <main className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">Settings &amp; Safety Guardrails</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Configure daily Autopilot limits, dream-role thresholds, blocked employers, and privacy erasure controls.
        </p>
      </header>
      <AutopilotGuardrailsCard />
      <AccountErasureCard />
    </main>
  );
}
