'use client';

import type { ReactElement } from 'react';

export type EmailApplyDraft = {
  to: string;
  subject: string;
  body: string;
  replyTo: string;
  bccTrack?: string;
};

export function buildMailtoHref(draft: EmailApplyDraft): string {
  const params = new URLSearchParams();
  params.set('subject', draft.subject);
  params.set('body', draft.body);
  if (draft.replyTo) params.set('reply-to', draft.replyTo);
  if (draft.bccTrack) params.set('bcc', draft.bccTrack);
  return `mailto:${encodeURIComponent(draft.to)}?${params.toString()}`;
}

export function EmailApplyComposer(props: {
  draft: EmailApplyDraft;
  pdfLink: string;
}): ReactElement {
  const href = buildMailtoHref(props.draft);
  return (
    <section
      aria-label="Guided email apply"
      className="rounded-lg border border-border bg-surface p-4 font-serif text-ink"
    >
      <p className="text-sm text-ink-secondary">
        Opens your mail client. JobsAutopilot never sends email for you.
      </p>
      <p className="mt-2 text-sm text-ink">Attachment link: {props.pdfLink}</p>
      <a
        href={href}
        data-mailto="true"
        className="mt-4 inline-flex min-h-12 items-center rounded-md border border-border-strong px-4 text-sm font-medium text-ink"
      >
        Compose in mail app
      </a>
    </section>
  );
}