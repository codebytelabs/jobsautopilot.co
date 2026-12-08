'use client';

import { resolveCvArchetype } from '@ja/core/country';
import { draftCoverAndRecruiterNote, restitchCvForJob } from '@ja/core/tailoring';
import { DEFAULT_ANSWER_VAULT, type AnswerVault, type AppliedApplication, type BaseCvProfile, type PortalJob, type ProfileLoop } from '@ja/core/types';
import { Check, ClipboardCopy, Download, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

export const OPEN_GUIDED_APPLY_EVENT = 'ja:open-guided-apply' as const;

export interface GuidedApplyOpenDetail { jobId?: string; applicationId?: string; application?: AppliedApplication; job?: PortalJob; }

export interface GuidedApplyDrawerProps {
  open: boolean;
  onClose: () => void;
  application: AppliedApplication | null;
  baseCv: BaseCvProfile;
  vault: AnswerVault;
  loop?: ProfileLoop | undefined;
  job?: PortalJob | undefined;
  onMarkSubmitted?: ((jobId: string) => void) | undefined;
}

function vaultRows(vault: AnswerVault): readonly (readonly [string, string])[] {
  return [
    ['Work Auth', vault.workAuthorizationSummary || 'Not set'],
    ['Notice Period', vault.noticePeriodLabel || 'Not set'],
    ['Compensation', vault.compensationExpectation || 'Not set'],
    ['LinkedIn', vault.linkedinUrl || 'Not set'],
    ['GitHub', vault.githubUrl || 'Not set'],
  ];
}

function formatVaultBlock(vault: AnswerVault, app: AppliedApplication): string {
  const lines = vaultRows(vault).map(([k, v]) => `${k}: ${v}`);
  if (vault.portfolioUrl) lines.push(`Portfolio: ${vault.portfolioUrl}`);
  const qa = app.restitchedPacket.screeningQa.map((q) => `Q: ${q.question}\nA: ${q.answer}`);
  return qa.length > 0 ? `${lines.join('\n')}\n\n${qa.join('\n\n')}` : lines.join('\n');
}

async function exportTailoredPdf(app: AppliedApplication, baseCv: BaseCvProfile, vault: AnswerVault): Promise<void> {
  const archetype = resolveCvArchetype(app.location, 'auto').id;
  const res = await fetch('/api/public/export-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ application: app, baseCv, archetype, answerVault: vault }) });
  if (!res.ok) return;
  const slug = app.company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tailored';
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug}-cv.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function VaultPreview({ vault, app }: { vault: AnswerVault; app: AppliedApplication }): ReactElement {
  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-canvas p-4 text-start">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-tertiary">Answer Vault &amp; Screening Q&amp;A</p>
      <dl className="grid gap-1.5 text-xs">
        {vaultRows(vault).map(([label, val]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-1 last:border-b-0">
            <dt className="font-medium text-ink-secondary">{label}</dt>
            <dd className="truncate text-end font-mono text-[11px] text-ink">{val}</dd>
          </div>
        ))}
      </dl>
      {app.restitchedPacket.screeningQa.slice(0, 3).map((qa) => (
        <div key={qa.id} className="rounded-lg border border-border bg-surface p-2.5 text-xs">
          <p className="font-semibold text-ink">{qa.question}</p><p className="mt-1 text-ink-secondary">{qa.answer}</p>
        </div>
      ))}
    </div>
  );
}

function GuidedActions(props: { app: AppliedApplication; baseCv: BaseCvProfile; vault: AnswerVault; coverText: string; sourceUrl: string | null; onMarkSubmitted?: ((jobId: string) => void) | undefined }): ReactElement {
  const [busyPdf, setBusyPdf] = useState(false);
  const [copied, setCopied] = useState<'cover' | 'vault' | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const copy = async (key: 'cover' | 'vault', text: string): Promise<void> => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1800);
  };
  return (
    <div className="grid gap-2">
      <button type="button" disabled={busyPdf} onClick={async () => { setBusyPdf(true); try { await exportTailoredPdf(props.app, props.baseCv, props.vault); } finally { setBusyPdf(false); } }} className="inline-flex items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50">
        <Download className="size-4" aria-hidden="true" /><span>{busyPdf ? 'Preparing Tailored .PDF…' : 'Download Tailored .PDF'}</span>
      </button>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => void copy('cover', props.coverText)} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong">
          {copied === 'cover' ? <Check className="size-3.5 text-emerald" aria-hidden="true" /> : <ClipboardCopy className="size-3.5" aria-hidden="true" />}
          <span>{copied === 'cover' ? 'Cover Letter Copied' : 'Copy Cover Letter'}</span>
        </button>
        <button type="button" onClick={() => void copy('vault', formatVaultBlock(props.vault, props.app))} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong">
          {copied === 'vault' ? <Check className="size-3.5 text-emerald" aria-hidden="true" /> : <ClipboardCopy className="size-3.5" aria-hidden="true" />}
          <span>{copied === 'vault' ? 'Vault Fields Copied' : 'Copy Answer Vault Fields'}</span>
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {props.sourceUrl ? (
          <a href={props.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cobalt-border bg-cobalt-tint px-3 py-2 text-xs font-semibold text-cobalt hover:bg-cobalt/10">
            <span>Open Employer Application ↗</span><ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        ) : <span className="inline-flex items-center justify-center rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-tertiary">No External URL</span>}
        <button type="button" onClick={() => { props.onMarkSubmitted?.(props.app.jobId); setSubmitted(true); }} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald/30 bg-emerald-tint px-3 py-2 text-xs font-semibold text-emerald hover:opacity-90">
          <Check className="size-3.5" aria-hidden="true" /><span>{submitted ? 'Marked as Submitted' : 'Mark as Submitted'}</span>
        </button>
      </div>
    </div>
  );
}

export function GuidedApplyDrawer(props: GuidedApplyDrawerProps): ReactElement | null {
  useEffect(() => {
    if (!props.open) return undefined;
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') props.onClose(); };
    window.addEventListener('keydown', onKey);
    return (): void => window.removeEventListener('keydown', onKey);
  }, [props.open, props.onClose]);

  const coverText = useMemo(() => {
    if (!props.application) return '';
    return props.loop && props.job
      ? draftCoverAndRecruiterNote(props.baseCv, props.loop, props.job, props.application.restitchedPacket).coverLetterBody
      : props.application.restitchedPacket.tailoredSummary;
  }, [props.application, props.baseCv, props.loop, props.job]);

  if (!props.open || !props.application) return null;
  const sourceUrl = props.job?.sourceUrl && /^https?:\/\//i.test(props.job.sourceUrl) ? props.job.sourceUrl : null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <button type="button" aria-label="Dismiss Guided Apply drawer" onClick={props.onClose} className="flex-1 cursor-default" />
      <aside role="dialog" aria-modal="true" aria-labelledby="guided-apply-title" className="fixed inset-y-0 end-0 z-50 flex w-full max-w-lg flex-col border-s border-border bg-surface text-start shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald"><ShieldCheck className="size-3.5" aria-hidden="true" />Guided Apply Kit · You Always Click Submit</span>
            <h2 id="guided-apply-title" className="mt-1 truncate font-sans text-base font-semibold text-ink">{props.application.roleTitle}</h2>
            <p className="text-xs text-ink-secondary">{props.application.company} · {props.application.location}</p>
          </div>
          <button type="button" onClick={props.onClose} aria-label="Close Guided Apply drawer" className="rounded-lg border border-border p-1.5 text-ink-secondary hover:bg-surface-subtle"><X className="size-4" aria-hidden="true" /></button>
        </header>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <GuidedActions app={props.application} baseCv={props.baseCv} vault={props.vault} coverText={coverText} sourceUrl={sourceUrl} onMarkSubmitted={props.onMarkSubmitted} />
          <div className="rounded-xl border border-border bg-canvas p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-tertiary">Tailored Cover Letter Preview</p>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary">{coverText}</p>
          </div>
          <VaultPreview vault={props.vault} app={props.application} />
        </div>
      </aside>
    </div>
  );
}

export function GuidedApplyDrawerHost(): ReactElement | null {
  const { state, applyOrApproveJob } = useAutopilot();
  const [detail, setDetail] = useState<GuidedApplyOpenDetail | null>(null);
  useEffect(() => {
    const onOpen = (e: Event): void => setDetail((e as CustomEvent<GuidedApplyOpenDetail | undefined>).detail ?? {});
    window.addEventListener(OPEN_GUIDED_APPLY_EVENT, onOpen);
    return (): void => window.removeEventListener(OPEN_GUIDED_APPLY_EVENT, onOpen);
  }, []);
  const resolved = useMemo(() => {
    if (!detail) return null;
    const existing = detail.application ?? state.applications.find((a) => a.id === detail.applicationId || a.jobId === detail.jobId);
    const job = detail.job ?? state.jobs.find((j) => j.id === (detail.jobId ?? existing?.jobId)) ?? state.jobs[0];
    const loop = state.loops.find((l) => l.id === (existing?.loopId ?? job?.matchedLoopId)) ?? state.loops[0];
    if (existing || !job || !loop) return { app: existing ?? state.applications[0] ?? null, job, loop };
    const app: AppliedApplication = { id: `guided-${job.id}`, jobId: job.id, loopId: loop.id, loopName: loop.name, company: job.company, roleTitle: job.title, location: job.location, salaryLabel: job.salaryLabel, atsProvider: job.atsProvider, matchScore: job.matchScore, stage: 'needs_1click', appliedVia: '1click_approved', appliedAtLabel: 'Ready for review', latestNote: 'Prepared in Guided Apply Kit.', restitchedPacket: restitchCvForJob(state.baseCv, loop, job), interviewPrepPoints: [] };
    return { app, job, loop };
  }, [detail, state]);
  if (!detail || !resolved?.app) return null;
  return <GuidedApplyDrawer open onClose={() => setDetail(null)} application={resolved.app} baseCv={state.baseCv} vault={state.answerVault ?? DEFAULT_ANSWER_VAULT} loop={resolved.loop} job={resolved.job} onMarkSubmitted={(jobId) => applyOrApproveJob(jobId, '1click_approved')} />;
}
