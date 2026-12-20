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
    <section className="space-y-2.5">
      <h3 className="text-sm font-semibold text-ink">Refund within 7 days</h3>
      <p className="text-sm text-ink-secondary">
        Automatic refund if purchase is within 7 days and fewer than 10 tailored CVs were used. Otherwise we open a
        support ticket.
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center justify-center rounded-lg border border-border-strong bg-surface-subtle px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-cobalt hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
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
      <p className="text-xs font-medium text-ink">Confirm you want to request a refund.</p>
      <div className="flex items-center gap-2">
        <button type="button" disabled={props.busy} onClick={props.onConfirm} className="rounded-lg bg-cobalt-btn px-3 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50">
          Confirm
        </button>
        <button type="button" disabled={props.busy} onClick={props.onClose} className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink disabled:opacity-50">
          Close
        </button>
      </div>
      {props.status ? <p role="status" className="text-xs font-medium text-emerald">{props.status}</p> : null}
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