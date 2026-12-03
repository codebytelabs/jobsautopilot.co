'use client';

import { useState, type ReactElement } from 'react';

export const SG_APAC_MANUAL_NOTICE =
  'Manual submit required — Singpass/MCF is never automated';

export type CopyKitField = {
  label: string;
  value: string;
};

export function GuidedCopyKit(props: {
  countryPack: string;
  applyUrl: string;
  pdfLabel: string;
  fields: readonly CopyKitField[];
}): ReactElement | null {
  const isSgApac = props.countryPack === 'sg_apac';
  const [copied, setCopied] = useState<string | null>(null);
  if (!isSgApac) return null;
  return (
    <section
      aria-label="Guided copy kit"
      className="mt-4 rounded-lg border border-border bg-surface p-4 font-serif text-ink"
    >
      <p className="text-sm font-semibold text-ink">{SG_APAC_MANUAL_NOTICE}</p>
      <p className="mt-2 text-sm text-ink-secondary">
        MyCareersFuture and Singpass portals stay on your device. Copy each row below.
      </p>
      <a
        href={props.applyUrl}
        className="mt-3 inline-flex min-h-12 items-center rounded-md border border-border px-4 text-sm text-ink"
        target="_blank"
        rel="noreferrer"
      >
        Open verified application link
      </a>
      <button
        type="button"
        className="ms-3 inline-flex min-h-12 items-center rounded-md border border-border px-4 text-sm text-ink"
      >
        {props.pdfLabel}
      </button>
      <ul className="mt-4 space-y-2">
        {props.fields.map((field) => (
          <CopyKitRow key={field.label} field={field} copied={copied} onCopy={setCopied} />
        ))}
      </ul>
    </section>
  );
}

function CopyKitRow({
  field,
  copied,
  onCopy,
}: {
  field: CopyKitField;
  copied: string | null;
  onCopy: (value: string | null) => void;
}): ReactElement {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-canvas p-3">
      <span className="text-sm text-ink-secondary">{field.label}</span>
      <button
        type="button"
        className="min-h-12 rounded-md border border-border-strong px-3 text-sm text-ink"
        onClick={() => copyField(field, onCopy)}
      >
        {copied === field.label ? 'Copied' : 'Copy'}
      </button>
    </li>
  );
}

async function copyField(field: CopyKitField, setCopied: (value: string | null) => void): Promise<void> {
  try {
    await navigator.clipboard.writeText(field.value);
    setCopied(field.label);
  } catch {
    setCopied(null);
  }
}