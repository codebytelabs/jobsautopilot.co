'use client';

import type { ReactElement } from 'react';
import { useState } from 'react';

type RefundRequestDialogProps = {
  onSubmit: () => Promise<{ outcome: 'refund' | 'ticket'; message?: string }>;
};

export function RefundRequestDialog({ onSubmit }: RefundRequestDialogProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleConfirm(): Promise<void> {
    setBusy(true);
    setStatus(null);
    try {
      const result = await onSubmit();
      setStatus(
        result.outcome === 'refund'
          ? 'Refund approved. Entitlement reverted to Free Explorer.'
          : result.message ?? 'Support ticket created.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{ marginBlockEnd: 'var(--space-4, 1rem)' }}>
      <h2 style={{ fontSize: '1rem', marginBlockEnd: 'var(--space-2, 0.5rem)' }}>Refund within 7 days</h2>
      <p style={{ fontSize: '0.875rem', marginBlockEnd: 'var(--space-2, 0.5rem)' }}>
        Automatic refund if purchase is within 7 days and fewer than 10 tailored CVs were used. Otherwise we open a
        support ticket.
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)}>
          Request refund
        </button>
      ) : (
        <RefundConfirmBox busy={busy} status={status} onConfirm={() => void handleConfirm()} onClose={() => setOpen(false)} />
      )}
    </section>
  );
}

function RefundConfirmBox(props: {
  busy: boolean;
  status: string | null;
  onConfirm: () => void;
  onClose: () => void;
}): ReactElement {
  return (
    <MotionStack style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2, 0.5rem)' }}>
      <p style={{ fontSize: '0.875rem' }}>Confirm you want to request a refund.</p>
      <div style={{ display: 'flex', gap: 'var(--space-2, 0.5rem)' }}>
        <button type="button" disabled={props.busy} onClick={props.onConfirm}>
          Confirm
        </button>
        <button type="button" disabled={props.busy} onClick={props.onClose}>
          Close
        </button>
      </div>
      {props.status ? <p role="status">{props.status}</p> : null}
    </MotionStack>
  );
}

function MotionStack({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}): ReactElement {
  return <div style={style}>{children}</div>;
}