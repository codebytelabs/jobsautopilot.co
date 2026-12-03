'use client';

import type { ReactElement } from 'react';

export function CommandKMenu(props: {
  open: boolean;
  onClose: () => void;
  onPasteUrl: () => void;
}): ReactElement | null {
  if (!props.open) return null;
  return (
    <dialog
      open
      aria-label="Queue command palette"
      className="fixed inset-x-4 top-24 z-50 m-auto max-w-lg rounded-md border border-border bg-canvas p-3 shadow-lg"
    >
      <p className="text-xs text-ink-secondary">Command palette</p>
      <button
        type="button"
        className="mt-2 block w-full rounded-md border border-border bg-surface px-3 py-2 text-start text-sm text-ink"
        onClick={() => {
          props.onPasteUrl();
          props.onClose();
        }}
      >
        Import job from URL
      </button>
      <button
        type="button"
        className="mt-2 text-sm text-ink-secondary underline"
        onClick={props.onClose}
      >
        Close
      </button>
    </dialog>
  );
}