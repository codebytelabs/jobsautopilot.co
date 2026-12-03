import type { ReactElement } from 'react';
import { BillingShell } from '../../../components/billing/billing-shell';

export default function BillingPage(): ReactElement {
  return (
    <section style={{ marginInline: 'auto', maxInlineSize: '48rem', paddingBlock: 'var(--space-6, 1.5rem)' }}>
      <h1 style={{ marginBlockEnd: 'var(--space-2, 0.5rem)' }}>Billing</h1>
      <p style={{ marginBlockEnd: 'var(--space-4, 1rem)', fontSize: '0.9375rem' }}>
        Transparent plans. One-time passes never auto-renew.
      </p>
      <BillingShell />
    </section>
  );
}