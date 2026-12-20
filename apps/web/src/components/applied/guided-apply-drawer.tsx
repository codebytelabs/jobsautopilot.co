'use client';

import { resolveCvArchetype } from '@ja/core/country';
import { draftCoverAndRecruiterNote, restitchCvForJob } from '@ja/core/tailoring';
import { DEFAULT_ANSWER_VAULT, type AnswerVault, type AppliedApplication, type AutopilotWorkspaceState, type BaseCvProfile, type PortalJob, type ProfileLoop } from '@ja/core/types';
import { Check, ClipboardCopy, Download, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isConfirmedSelfReported } from '../../lib/autopilot/submission-state';
import { ConfirmSubmissionDialog } from './confirm-submission-dialog';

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
  onUndoSubmission?: ((applicationId: string) => void) | undefined;
}

type CopyState = 'cover' | 'vault' | 'vault_open' | null;

async function copyText(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
  }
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

function PrimaryGuidedActions(props: {
  busyPdf: boolean; copied: CopyState; submitted: boolean; sourceUrl: string | null;
  onCopyAndOpen: () => void; onDownloadPdf: () => void; onRequestConfirm: () => void; onUndo?: (() => void) | undefined;
}): ReactElement {
  return (
    <div className="grid gap-2">
      <button type="button" disabled={!props.sourceUrl} onClick={props.onCopyAndOpen} title={!props.sourceUrl ? 'No external employer URL for this role' : undefined} className="inline-flex items-center justify-center gap-2 rounded-lg bg-cobalt-btn px-4 py-2.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50">
        {props.copied === 'vault_open' ? <Check className="size-4" aria-hidden="true" /> : <ExternalLink className="size-4" aria-hidden="true" />}
        <span>{props.copied === 'vault_open' ? 'Vault Copied · Opening Role ↗' : 'Copy Vault & Open Role'}</span>
      </button>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button type="button" disabled={props.busyPdf} onClick={props.onDownloadPdf} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cobalt-border bg-cobalt-tint px-3 py-2 text-xs font-semibold text-cobalt hover:bg-cobalt/10 disabled:opacity-50">
          <Download className="size-3.5" aria-hidden="true" /><span>{props.busyPdf ? 'Preparing Tailored PDF…' : 'Download Tailored PDF'}</span>
        </button>
        {props.submitted && props.onUndo ? (
          <button type="button" onClick={props.onUndo} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-ink hover:border-border-strong">
            <span>Undo submission record</span>
          </button>
        ) : (
          <button type="button" onClick={props.onRequestConfirm} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald/30 bg-emerald-tint px-3 py-2 text-xs font-semibold text-emerald hover:opacity-90">
            <Check className="size-3.5" aria-hidden="true" /><span>{props.submitted ? 'Submitted by you' : 'I Submitted — Log to Applied'}</span>
          </button>
        )}
      </div>
    </div>
  );
}

function SecondaryGuidedActions(props: {
  copied: CopyState;
  sourceUrl: string | null;
  onCopyCover: () => void;
  onCopyVault: () => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      <button type="button" onClick={props.onCopyCover} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong">
        {props.copied === 'cover' ? <Check className="size-3.5 text-emerald" aria-hidden="true" /> : <ClipboardCopy className="size-3.5" aria-hidden="true" />}
        <span>{props.copied === 'cover' ? 'Cover Copied' : 'Copy Cover Letter'}</span>
      </button>
      <button type="button" onClick={props.onCopyVault} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong">
        {props.copied === 'vault' ? <Check className="size-3.5 text-emerald" aria-hidden="true" /> : <ClipboardCopy className="size-3.5" aria-hidden="true" />}
        <span>{props.copied === 'vault' ? 'Vault Copied' : 'Copy Answer Vault'}</span>
      </button>
      {props.sourceUrl ? (
        <a href={props.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong">
          <span>Open Role ↗</span><ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      ) : <span className="inline-flex items-center justify-center rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-tertiary">No External URL</span>}
    </div>
  );
}

function GuidedActions(props: { app: AppliedApplication; baseCv: BaseCvProfile; vault: AnswerVault; coverText: string; sourceUrl: string | null; onMarkSubmitted?: ((jobId: string) => void) | undefined; onUndoSubmission?: ((appId: string) => void) | undefined }): ReactElement {
  const [busyPdf, setBusyPdf] = useState(false);
  const [copied, setCopied] = useState<CopyState>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [localConfirmed, setLocalConfirmed] = useState(false);
  const submitted = isConfirmedSelfReported(props.app) || localConfirmed;
  const copy = async (key: Exclude<CopyState, null>, text: string): Promise<void> => {
    await copyText(text); setCopied(key); window.setTimeout(() => setCopied(null), 1800);
  };
  const onCopyAndOpen = (): void => {
    if (props.sourceUrl && typeof window !== 'undefined') window.open(props.sourceUrl, '_blank', 'noopener,noreferrer');
    void copy('vault_open', formatVaultBlock(props.vault, props.app));
  };
  const onDownloadPdf = async (): Promise<void> => {
    setBusyPdf(true); try { await exportTailoredPdf(props.app, props.baseCv, props.vault); } finally { setBusyPdf(false); }
  };
  const onConfirm = (): void => { props.onMarkSubmitted?.(props.app.jobId); setLocalConfirmed(true); setConfirmOpen(false); };
  const onUndo = props.onUndoSubmission ? (): void => { props.onUndoSubmission?.(props.app.id); setLocalConfirmed(false); } : undefined;
  return (
    <div className="grid gap-2">
      <PrimaryGuidedActions busyPdf={busyPdf} copied={copied} submitted={submitted} sourceUrl={props.sourceUrl} onCopyAndOpen={onCopyAndOpen} onDownloadPdf={() => void onDownloadPdf()} onRequestConfirm={() => setConfirmOpen(true)} onUndo={onUndo} />
      <SecondaryGuidedActions copied={copied} sourceUrl={props.sourceUrl} onCopyCover={() => void copy('cover', props.coverText)} onCopyVault={() => void copy('vault', formatVaultBlock(props.vault, props.app))} />
      <ConfirmSubmissionDialog open={confirmOpen} company={props.app.company} roleTitle={props.app.roleTitle} onConfirm={onConfirm} onCancel={() => setConfirmOpen(false)} />
    </div>
  );
}

function GuidedDrawerHeader({ app, onClose }: { app: AppliedApplication; onClose: () => void }): ReactElement {
  return (
    <header className="shrink-0 flex items-start justify-between gap-3 border-b border-border bg-surface px-5 py-3.5">
      <div className="min-w-0">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald"><ShieldCheck className="size-3.5" aria-hidden="true" />Human-Confirmed Guided Apply · You Always Click Submit</span>
        <h2 id="guided-apply-title" className="mt-1 truncate font-sans text-base font-semibold text-ink">{app.roleTitle}</h2>
        <p className="text-xs text-ink-secondary">{app.company} · {app.location}</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Close Guided Apply drawer" className="rounded-lg border border-border p-1.5 text-ink-secondary hover:bg-surface-subtle"><X className="size-4" aria-hidden="true" /></button>
    </header>
  );
}

function emitTelemetry(event: 'guided_apply_opened', meta?: Record<string, string | number | boolean>): void {
  if (typeof fetch !== 'function') return;
  void fetch('/api/public/telemetry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(meta ? { event, meta } : { event }),
  }).catch(() => undefined);
}

export function GuidedApplyDrawer(props: GuidedApplyDrawerProps): ReactElement | null {
  const appId = props.application?.id;
  const atsProvider = props.application?.atsProvider;
  useEffect(() => {
    if (!props.open) return undefined;
    if (appId) emitTelemetry('guided_apply_opened', atsProvider ? { atsProvider } : undefined);
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') props.onClose(); };
    window.addEventListener('keydown', onKey);
    return (): void => window.removeEventListener('keydown', onKey);
  }, [props.open, props.onClose, appId, atsProvider]);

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
      <div role="dialog" aria-modal="true" aria-labelledby="guided-apply-title" className="fixed inset-y-0 end-0 z-50 flex max-h-dvh w-full max-w-lg flex-col overflow-y-auto border-s border-border bg-surface text-start shadow-2xl">
        <GuidedDrawerHeader app={props.application} onClose={props.onClose} />
        <div className="shrink-0 border-b border-border bg-surface px-5 py-3.5">
          <GuidedActions app={props.application} baseCv={props.baseCv} vault={props.vault} coverText={coverText} sourceUrl={sourceUrl} onMarkSubmitted={props.onMarkSubmitted} onUndoSubmission={props.onUndoSubmission} />
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-xl border border-border bg-canvas p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-tertiary">Tailored Cover Letter Preview</p>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary">{coverText}</p>
          </div>
          <VaultPreview vault={props.vault} app={props.application} />
        </div>
      </div>
    </div>
  );
}

function getWindowSelectedJobId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const win = window as Window & { __jaSelectedJob?: string };
  return typeof win.__jaSelectedJob === 'string' && win.__jaSelectedJob.trim() ? win.__jaSelectedJob : undefined;
}

function buildFreshGuidedApp(state: AutopilotWorkspaceState, job: PortalJob, loop: ProfileLoop): AppliedApplication {
  return {
    id: `guided-${job.id}`, jobId: job.id, loopId: loop.id, loopName: loop.name,
    company: job.company, roleTitle: job.title, location: job.location, salaryLabel: job.salaryLabel,
    atsProvider: job.atsProvider, matchScore: job.matchScore, stage: 'needs_1click',
    appliedVia: '1click_approved', appliedAtLabel: 'Ready for review', latestNote: 'Prepared in Guided Apply Kit.',
    restitchedPacket: restitchCvForJob(state.baseCv, loop, job, state.answerVault ? { vault: state.answerVault } : undefined), interviewPrepPoints: [],
  };
}

function resolveGuidedTarget(
  detail: GuidedApplyOpenDetail,
  state: AutopilotWorkspaceState,
): { app: AppliedApplication | null; job: PortalJob | undefined; loop: ProfileLoop | undefined } {
  const explicitJobId = detail.job?.id ?? detail.jobId;
  const targetJobId = explicitJobId ?? detail.application?.jobId ?? getWindowSelectedJobId();
  const matchedDetailApp = detail.application && (!explicitJobId || detail.application.jobId === explicitJobId)
    ? detail.application
    : undefined;
  const existing = matchedDetailApp ?? state.applications.find((a) =>
    (detail.applicationId && a.id === detail.applicationId) || (targetJobId && a.jobId === targetJobId),
  );
  const job = detail.job
    ?? (targetJobId ? state.jobs.find((j) => j.id === targetJobId) : undefined)
    ?? (existing ? state.jobs.find((j) => j.id === existing.jobId) : undefined)
    ?? (explicitJobId ? undefined : state.jobs[0]);
  const loop = state.loops.find((l) => l.id === (existing?.loopId ?? job?.matchedLoopId))
    ?? state.loops.find((l) => l.isActive)
    ?? state.loops[0];
  if (existing && (!explicitJobId || existing.jobId === explicitJobId)) {
    const app = job && loop
      ? { ...existing, restitchedPacket: { ...existing.restitchedPacket, screeningQa: restitchCvForJob(state.baseCv, loop, job, state.answerVault ? { vault: state.answerVault } : undefined).screeningQa } }
      : existing;
    return { app, job, loop };
  }
  if (job && loop) return { app: buildFreshGuidedApp(state, job, loop), job, loop };
  if (explicitJobId || getWindowSelectedJobId()) return { app: null, job, loop };
  return { app: state.applications[0] ?? null, job, loop };
}

export function GuidedApplyDrawerHost(): ReactElement | null {
  const { state, prepareApplication, confirmExternalSubmission, undoSubmissionRecord } = useAutopilot();
  const [detail, setDetail] = useState<GuidedApplyOpenDetail | null>(null);
  useEffect(() => {
    const onOpen = (e: Event): void => setDetail((e as CustomEvent<GuidedApplyOpenDetail | undefined>).detail ?? {});
    window.addEventListener(OPEN_GUIDED_APPLY_EVENT, onOpen);
    return (): void => window.removeEventListener(OPEN_GUIDED_APPLY_EVENT, onOpen);
  }, []);
  const resolved = useMemo(() => (detail ? resolveGuidedTarget(detail, state) : null), [detail, state]);
  if (!detail || !resolved?.app) return null;
  const onMarkSubmitted = (jobId: string): void => {
    const app = prepareApplication(jobId, '1click_approved');
    if (app) confirmExternalSubmission(app.id, { confirmed: true });
  };
  return <GuidedApplyDrawer open onClose={() => setDetail(null)} application={resolved.app} baseCv={state.baseCv} vault={state.answerVault ?? DEFAULT_ANSWER_VAULT} loop={resolved.loop} job={resolved.job} onMarkSubmitted={onMarkSubmitted} onUndoSubmission={(appId) => { undoSubmissionRecord(appId); }} />;
}
