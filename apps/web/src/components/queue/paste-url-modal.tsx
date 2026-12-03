'use client';

import { useState, type FormEvent, type ReactElement } from 'react';
import { parsePasteUrlInput } from './paste-url';

export function PasteUrlModal(props: {
  open: boolean;
  onClose: () => void;
  onImport: (url: string) => void;
}): ReactElement | null {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!props.open) return null;
  return (
    <dialog
      open
      aria-label="Paste job URL"
      className="fixed inset-0 z-50 m-auto max-w-md rounded-md border border-border bg-canvas p-4 text-ink shadow-lg"
    >
      <PasteUrlForm
        value={value}
        error={error}
        onValueChange={setValue}
        onClose={props.onClose}
        onSubmit={(event) => onPasteSubmit(event, value, setError, props.onImport, () => setValue(''))}
      />
    </dialog>
  );
}

function PasteUrlForm(props: {
  value: string;
  error: string | null;
  onValueChange: (val: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
}): ReactElement {
  return (
    <form onSubmit={props.onSubmit}>
      <h2 className="font-serif text-base font-medium">Import from URL</h2>
      <p className="mt-1 text-xs text-ink-secondary">Tier-1 ATS and company career pages only.</p>
      <label className="mt-3 block text-sm text-ink-secondary">
        Job URL
        <input className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink" value={props.value} onChange={(e) => props.onValueChange(e.target.value)} />
      </label>
      {props.error ? <p className="mt-2 text-sm text-crimson">{props.error}</p> : null}
      <div className="mt-4 flex gap-2">
        <button type="submit" className="rounded-md border border-border bg-surface-subtle px-3 py-2 text-sm">Import</button>
        <button type="button" className="rounded-md border border-border px-3 py-2 text-sm text-ink-secondary" onClick={props.onClose}>Cancel</button>
      </div>
    </form>
  );
}

function onPasteSubmit(
  event: FormEvent,
  value: string,
  setError: (message: string | null) => void,
  onImport: (url: string) => void,
  reset: () => void,
): void {
  event.preventDefault();
  const parsed = parsePasteUrlInput(value);
  if (!parsed.ok) {
    setError(parsed.message);
    return;
  }
  setError(null);
  onImport(parsed.url);
  reset();
}