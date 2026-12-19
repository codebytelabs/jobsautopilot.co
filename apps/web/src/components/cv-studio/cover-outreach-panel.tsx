'use client';

import { cleanLocationField, dedupeContactParts, detectEchoTraps, resolveVisualTheme, type EchoTrapReport } from '@ja/core/tailoring';
import type { BaseCvProfile, CoverNoteDraft, CvVisualTheme } from '@ja/core/types';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Copy, Download, FileText, Printer } from 'lucide-react';
import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot, type AutopilotContextValue } from '../../lib/autopilot/autopilot-provider';
import { useOptionalEntitlement } from '../../lib/billing/entitlement-provider';
import { PAPER_THEME_STYLES } from './paper-sheet-styles';

export interface CoverOutreachPanelProps {
  draft: CoverNoteDraft;
  company: string;
  candidateName?: string | undefined;
  headline?: string | undefined;
  contactLine?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  location?: string | undefined;
  linkedinUrl?: string | undefined;
  theme?: CvVisualTheme | string | undefined;
  paperSize?: 'letter' | 'A4' | undefined;
  roleTitle?: string | undefined;
  postingText?: string | undefined;
  hardKeywords?: readonly string[] | undefined;
}

interface ResolvedCoverMeta {
  readonly candidateName: string;
  readonly headline?: string | undefined;
  readonly contactLine: string;
  readonly email?: string | undefined;
  readonly phone?: string | undefined;
  readonly location?: string | undefined;
  readonly linkedinUrl?: string | undefined;
  readonly theme: CvVisualTheme;
  readonly paperSize: 'letter' | 'A4';
}

function useOptionalAutopilot(): AutopilotContextValue | null {
  try { return useAutopilot(); } catch { return null; }
}

function buildContactLine(props: CoverOutreachPanelProps, baseCv?: BaseCvProfile): string {
  if (props.contactLine?.trim()) return dedupeContactParts([props.contactLine]).join(' | ');
  const [email, phone, linkedinUrl] = [
    props.email ?? baseCv?.email,
    props.phone ?? baseCv?.phone,
    props.linkedinUrl ?? baseCv?.linkedinUrl,
  ];
  const rawLocation = props.location ?? baseCv?.location;
  const cleanLoc = rawLocation ? cleanLocationField(rawLocation, [email, phone, linkedinUrl]) : undefined;
  return dedupeContactParts([cleanLoc, phone, email, linkedinUrl]).join(' | ');
}

function resolveCoverMeta(props: CoverOutreachPanelProps, autopilot: AutopilotContextValue | null): ResolvedCoverMeta {
  const baseCv = autopilot?.state.baseCv;
  const settings = autopilot?.state.settings;
  const theme = resolveVisualTheme(props.theme ?? settings?.preferredVisualTheme);
  const paperSize = props.paperSize ?? (settings?.preferredArchetype === 'americas_letter' ? 'letter' : 'A4');
  const candidateName = props.candidateName?.trim() || baseCv?.fullName?.trim() || 'Candidate';
  const [headline, email, phone, location, linkedinUrl] = [
    props.headline ?? baseCv?.headline,
    props.email ?? baseCv?.email,
    props.phone ?? baseCv?.phone,
    props.location ?? baseCv?.location,
    props.linkedinUrl ?? baseCv?.linkedinUrl,
  ];
  return {
    candidateName, contactLine: buildContactLine(props, baseCv), theme, paperSize,
    ...(headline ? { headline } : {}), ...(email ? { email } : {}), ...(phone ? { phone } : {}), ...(location ? { location } : {}), ...(linkedinUrl ? { linkedinUrl } : {}),
  };
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function printMatchedCoverHtml(draft: CoverNoteDraft, company: string, meta: ResolvedCoverMeta, roleTitle?: string): void {
  const isSans = meta.theme === 'modern_minimal' || meta.theme === 'executive_international';
  const font = isSans ? 'system-ui, -apple-system, sans-serif' : 'Georgia, "Times New Roman", serif';
  const paras = draft.coverLetterBody.split(/\n\s*\n/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"/><title>${escapeHtml(meta.candidateName)} Cover Letter</title><style>body{font-family:${font};color:#111827;margin:0.75in;line-height:1.55;font-size:11pt;}header{border-bottom:1px solid #374151;padding-bottom:8px;margin-bottom:18px;text-align:${isSans ? 'left' : 'center'};}h1{margin:0;font-size:16pt;}.contact{font-size:9.5pt;color:#4b5563;margin-top:4px;}</style></head><body><header><h1>${escapeHtml(meta.candidateName)}</h1><div class="contact">${escapeHtml(meta.contactLine)}</div></header><p><strong>${escapeHtml(company)}${roleTitle ? ` — ${escapeHtml(roleTitle)}` : ''} Hiring Team</strong></p><p><strong>Re:</strong> ${escapeHtml(draft.subjectLine)}</p>${paras}</body></html>`;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', insetInlineEnd: '0', insetBlockEnd: '0', width: '0', height: '0', border: '0' });
  frame.srcdoc = html;
  document.body.appendChild(frame);
  frame.onload = (): void => {
    const win = frame.contentWindow;
    if (!win) { frame.remove(); return; }
    win.focus();
    win.print();
    window.setTimeout(() => frame.remove(), 1000);
  };
}

function MatchedCoverPaperPreview({ draft, company, roleTitle, meta }: { draft: CoverNoteDraft; company: string; roleTitle?: string | undefined; meta: ResolvedCoverMeta }): ReactElement {
  const style = PAPER_THEME_STYLES[meta.theme];
  const isHarvard = meta.theme === 'harvard_finance';
  const paragraphs = draft.coverLetterBody.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);
  const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());

  return (
    <article aria-label="Matched typography cover letter preview" className={`rounded-lg border border-border bg-white p-6 text-zinc-900 shadow-sm sm:p-8 ${style.fontClass}`}>
      <header className={`pb-3 ${style.headerBorderClass} ${style.headerAlignClass}`}>
        <h3 className={`text-lg font-semibold tracking-tight ${style.nameColorClass} ${isHarvard ? 'uppercase' : ''}`}>{meta.candidateName}</h3>
        {meta.contactLine ? <p className="mt-1 text-xs text-zinc-600">{meta.contactLine}</p> : null}
      </header>
      <div className="mt-5 space-y-3 text-[13px] leading-relaxed text-zinc-800">
        <p className="text-xs text-zinc-500">{dateLabel}</p>
        <p className="font-semibold text-zinc-900">{company}{roleTitle ? ` \u2014 ${roleTitle}` : ''} Hiring Team</p>
        <p className="text-xs text-zinc-700"><span className="font-semibold">Re:</span> {draft.subjectLine}</p>
        <div className="space-y-3 pt-1">{paragraphs.map((para, idx) => <p key={idx} className="whitespace-pre-line">{para}</p>)}</div>
      </div>
    </article>
  );
}

function CoverToolbar({ company, copied, busy, onPdf, onDocx, onPrint, onCopy }: {
  company: string; copied: boolean; busy: 'pdf' | 'docx' | null;
  onPdf: () => void; onDocx: () => void; onPrint: () => void; onCopy: () => void;
}): ReactElement {
  const pri = 'inline-flex items-center gap-1.5 rounded-md bg-cobalt-btn px-2.5 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt disabled:opacity-50';
  const sec = 'inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt disabled:opacity-50';
  const freePill = 'rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300';
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-ink-tertiary">Matched cover sheet for <span className="font-medium text-ink">{company}</span>{copied ? <span className="ms-2 text-emerald">Copied to clipboard.</span> : null}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" disabled={busy !== null} onClick={onPdf} className={pri}><Download className="size-3.5" aria-hidden="true" /><span>{busy === 'pdf' ? 'Exporting\u2026' : 'Download Cover .PDF'}</span></button>
        <button type="button" disabled={busy !== null} onClick={onDocx} className={sec}><FileText className="size-3.5" aria-hidden="true" /><span>{busy === 'docx' ? 'Exporting\u2026' : 'Download Cover .DOCX'}</span></button>
        <button type="button" onClick={onPrint} className={sec}><Printer className="size-3.5" aria-hidden="true" /><span>Print</span>{' '}<span className={freePill}>Free</span></button>
        <button type="button" onClick={onCopy} className={sec}><Copy className="size-3.5" aria-hidden="true" /><span>Copy Text</span>{' '}<span className={freePill}>Free</span></button>
      </div>
    </div>
  );
}

function ColdNoteCard({ body, onCopy }: { body: string; onCopy: () => void }): ReactElement {
  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-sans text-sm font-semibold text-ink">Hiring Manager Cold Note</h3>
        <button type="button" onClick={onCopy} className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs font-medium text-ink-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
          <Copy className="size-3.5" aria-hidden="true" /><span>Copy</span>{' '}<span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">Free</span>
        </button>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary">{body}</p>
    </section>
  );
}

async function exportCoverDocument(
  format: 'pdf' | 'docx',
  payload: Record<string, unknown>,
  slug: string,
  entitlement: ReturnType<typeof useOptionalEntitlement>,
  onFreeEscape: () => void,
): Promise<void> {
  const endpoint = format === 'pdf' ? '/api/public/export-cover-pdf' : '/api/public/export-cover-docx';
  const res = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  if (res.status === 401 || res.status === 402) {
    const handled = entitlement ? await entitlement.handleQuotaError(res, { onFreeEscape }) : false;
    if (!handled) {
      const detail = (await res.clone().json().catch(() => ({}))) as Record<string, unknown>;
      window.dispatchEvent(new CustomEvent('ja:quota-blocked', { detail: { ...detail, status: res.status } }));
    }
    return;
  }
  if (res.ok) {
    saveBlob(await res.blob(), `${slug}-cover-letter.${format}`);
    void entitlement?.refreshEntitlement();
  }
}

function resolvePostingContext(
  props: CoverOutreachPanelProps,
  autopilot: AutopilotContextValue | null,
): { postingText: string; hardKeywords: readonly string[] } {
  if (props.postingText !== undefined) {
    return { postingText: props.postingText, hardKeywords: props.hardKeywords ?? [] };
  }
  const job = autopilot?.state.jobs.find(
    (j) => j.company.toLowerCase() === props.company.toLowerCase() && (!props.roleTitle || j.title.toLowerCase() === props.roleTitle.toLowerCase()),
  );
  if (!job) return { postingText: '', hardKeywords: props.hardKeywords ?? [] };
  return {
    postingText: `${job.title} ${job.descriptionSummary}`,
    hardKeywords: props.hardKeywords ?? [job.title, ...job.requiredSkills],
  };
}

function EchoTrapHitList({ report }: { report: EchoTrapReport }): ReactElement {
  const allHits = [...report.phraseLifts, ...report.voiceAndAiTells];
  return (
    <ul className="mt-2 space-y-1.5 border-t border-amber-500/20 pt-2 text-[11px] text-ink-secondary">
      {allHits.map((hit, idx) => (
        <li key={`${hit.kind}-${hit.phrase}-${idx}`} className="leading-snug">
          <span className="font-semibold text-amber-800 dark:text-amber-200">&ldquo;{hit.phrase}&rdquo;</span>
          {' \u2014 '}{hit.suggestion}
        </li>
      ))}
    </ul>
  );
}

function EchoTrapPanel({ report }: { report: EchoTrapReport }): ReactElement {
  const [open, setOpen] = useState(false);
  if (report.clean) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-border bg-emerald-tint/60 px-3 py-2" aria-label="Echo-Trap & Human Voice Check">
        <span className="text-[11px] font-semibold text-ink">Echo-Trap &amp; Human Voice Check</span>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-border bg-surface px-2 py-0.5 text-[11px] font-semibold text-emerald">
          <CheckCircle2 className="size-3" aria-hidden="true" />
          <span>{report.summaryLabel}</span>
        </span>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2" aria-label="Echo-Trap & Human Voice Check">
      <button type="button" onClick={() => setOpen((prev) => !prev)} aria-expanded={open} className="flex w-full flex-wrap items-center justify-between gap-2 text-start">
        <span className="text-[11px] font-semibold text-ink">Echo-Trap &amp; Human Voice Check</span>
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-surface px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          <AlertTriangle className="size-3" aria-hidden="true" />
          <span>{report.summaryLabel}</span>
          {open ? <ChevronUp className="size-3" aria-hidden="true" /> : <ChevronDown className="size-3" aria-hidden="true" />}
        </span>
      </button>
      {open ? <EchoTrapHitList report={report} /> : null}
    </div>
  );
}

export function CoverOutreachPanel(props: CoverOutreachPanelProps): ReactElement {
  const autopilot = useOptionalAutopilot();
  const entitlement = useOptionalEntitlement();
  const [copied, setCopied] = useState<'cover' | 'note' | null>(null);
  const [busy, setBusy] = useState<'pdf' | 'docx' | null>(null);
  const meta = useMemo(() => resolveCoverMeta(props, autopilot), [props, autopilot]);
  const postingCtx = useMemo(() => resolvePostingContext(props, autopilot), [props, autopilot]);
  const echoReport = useMemo(() => detectEchoTraps({ draftText: props.draft.coverLetterBody, postingText: postingCtx.postingText, hardKeywords: postingCtx.hardKeywords }), [props.draft.coverLetterBody, postingCtx]);
  const slug = props.company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cover-letter';
  const copyText = useCallback(async (text: string, kind: 'cover' | 'note'): Promise<void> => {
    try { await navigator.clipboard.writeText(text); setCopied(kind); window.setTimeout(() => setCopied(null), 2000); } catch { setCopied(null); }
  }, []);
  const onExport = (format: 'pdf' | 'docx'): void => {
    setBusy(format);
    const payload = { ...meta, company: props.company, roleTitle: props.roleTitle, subjectLine: props.draft.subjectLine, body: props.draft.coverLetterBody, draft: props.draft };
    void exportCoverDocument(format, payload, slug, entitlement, () => void copyText(props.draft.coverLetterBody, 'cover')).finally(() => setBusy(null));
  };

  return (
    <div className="space-y-4">
      <h3 className="font-sans text-sm font-semibold text-ink">Cover Letter</h3>
      <EchoTrapPanel report={echoReport} />
      <CoverToolbar company={props.company} copied={copied !== null} busy={busy} onPdf={() => onExport('pdf')} onDocx={() => onExport('docx')} onPrint={() => printMatchedCoverHtml(props.draft, props.company, meta, props.roleTitle)} onCopy={() => void copyText(props.draft.coverLetterBody, 'cover')} />
      <MatchedCoverPaperPreview draft={props.draft} company={props.company} roleTitle={props.roleTitle} meta={meta} />
      <ColdNoteCard body={props.draft.recruiterColdNote} onCopy={() => void copyText(props.draft.recruiterColdNote, 'note')} />
    </div>
  );
}
