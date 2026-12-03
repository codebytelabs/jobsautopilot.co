'use client';

import { useCallback, type ReactElement } from 'react';

export function InboundAliasSetup(props: {
  open: boolean;
  uidToken: string;
  onClose: () => void;
}): ReactElement | null {
  const alias = `${props.uidToken}@track.jobsautopilot.co`;
  const copyAlias = useCallback(async () => {
    await navigator.clipboard.writeText(alias);
  }, [alias]);

  if (!props.open) return null;

  return (
    <MotionModal onClose={props.onClose}>
      <h2 className="font-serif text-xl font-medium text-ink">Zero-CASA inbound alias</h2>
      <p className="mt-2 text-sm text-ink-secondary">
        Forward employer replies to this address so JobsAutopilot can classify ATS updates without reading unrelated mail.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="rounded-md border border-border bg-surface-subtle px-3 py-2 text-sm text-ink">{alias}</code>
        <button type="button" className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-ink hover:bg-surface-subtle" onClick={() => void copyAlias()}>
          Copy alias
        </button>
      </div>
      <AliasInstructions alias={alias} />
      <button type="button" className="mt-6 inline-flex min-h-12 min-w-12 items-center justify-center rounded-md bg-ink px-4 text-sm font-medium text-surface" onClick={props.onClose}>
        Done
      </button>
    </MotionModal>
  );
}

function AliasInstructions({ alias }: { alias: string }): ReactElement {
  return (
    <div className="mt-6 space-y-3 text-sm text-ink-secondary">
      <p>
        <strong className="text-ink">Gmail (1 min):</strong> Settings → Filters → Create filter →
        To contains <code className="text-ink">@track.jobsautopilot.co</code> → Forward to your
        inbox and apply label &quot;Job replies&quot;.
      </p>
      <p>
        <strong className="text-ink">Outlook (1 min):</strong> Rules → Add rule → Apply when
        received from employers you applied via JobsAutopilot → Forward to{' '}
        <code className="text-ink">{alias}</code>.
      </p>
    </div>
  );
}

function MotionModal(props: { onClose: () => void; children: React.ReactNode }): ReactElement {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Inbound alias setup"
    >
      <MotionModalBody onClose={props.onClose}>{props.children}</MotionModalBody>
    </div>
  );
}

function MotionModalBody(props: { onClose: () => void; children: React.ReactNode }): ReactElement {
  return (
    <MotionModalSurface onClose={props.onClose}>{props.children}</MotionModalSurface>
  );
}

function MotionModalSurface(props: { onClose: () => void; children: React.ReactNode }): ReactElement {
  return (
    <section className="max-w-lg rounded-lg border border-border bg-surface p-6 shadow-lg">
      {props.children}
    </section>
  );
}