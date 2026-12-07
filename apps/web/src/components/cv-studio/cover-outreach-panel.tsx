'use client';

import type { CoverNoteDraft } from '@ja/core/types';
import { Copy, Download } from 'lucide-react';
import { useCallback, useState, type ReactElement } from 'react';

export interface CoverOutreachPanelProps {
  draft: CoverNoteDraft;
  company: string;
}

function saveTextFile(body: string, filename: string): void {
  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function buildCoverDownloadBody(draft: CoverNoteDraft): string {
  return [
    `Subject: ${draft.subjectLine}`,
    '',
    '--- Cover Letter ---',
    draft.coverLetterBody,
    '',
    '--- Hiring Manager Note (70 words) ---',
    draft.recruiterColdNote,
  ].join('\n');
}

function CopyBlock({
  title,
  body,
  onCopy,
}: {
  title: string;
  body: string;
  onCopy: () => void;
}): ReactElement {
  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-sans text-sm font-semibold text-ink">{title}</h3>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <Copy className="size-3.5" aria-hidden="true" />
          Copy
        </button>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary">{body}</p>
    </section>
  );
}

function CoverOutreachToolbar({
  company,
  copied,
  onDownload,
}: {
  company: string;
  copied: boolean;
  onDownload: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-ink-tertiary">
        Tailored for <span className="font-medium text-ink">{company}</span>
        {copied ? <span className="ms-2 text-emerald">Copied to clipboard.</span> : null}
      </p>
      <button
        type="button"
        onClick={onDownload}
        className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-ink-secondary hover:text-ink"
      >
        <Download className="size-3.5" aria-hidden="true" />
        Download .txt
      </button>
    </div>
  );
}

export function CoverOutreachPanel({ draft, company }: CoverOutreachPanelProps): ReactElement {
  const [copied, setCopied] = useState<'cover' | 'note' | null>(null);
  const slug = company.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'outreach';

  const copyText = useCallback(async (text: string, kind: 'cover' | 'note'): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }, []);

  const downloadAll = useCallback((): void => {
    saveTextFile(buildCoverDownloadBody(draft), `${slug}-cover-and-note.txt`);
  }, [draft, slug]);

  return (
    <div className="space-y-4">
      <CoverOutreachToolbar company={company} copied={copied !== null} onDownload={downloadAll} />
      <p className="rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-secondary">
        <span className="font-medium text-ink">Subject:</span> {draft.subjectLine}
      </p>
      <CopyBlock title="Cover Letter" body={draft.coverLetterBody} onCopy={() => void copyText(draft.coverLetterBody, 'cover')} />
      <CopyBlock
        title="Hiring Manager Cold Note"
        body={draft.recruiterColdNote}
        onCopy={() => void copyText(draft.recruiterColdNote, 'note')}
      />
    </div>
  );
}