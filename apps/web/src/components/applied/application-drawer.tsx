'use client';

import { resolveCvArchetype } from '@ja/core/country';
import { compileLatexCv, draftCoverAndRecruiterNote, restitchCvForJob } from '@ja/core/tailoring';
import type { AnswerVault, ApplicationStage, AppliedApplication, BaseCvProfile, PortalJob, ProfileLoop } from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT } from '@ja/core/types';
import { getMatchTone, getStageTone } from '@ja/ui';
import { Download, FileText, ShieldCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactElement, type RefObject } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { getApplicationStageDisplayLabel, isConfirmedSelfReported } from '../../lib/autopilot/submission-state';
import { ConfirmSubmissionDialog } from './confirm-submission-dialog';

type DrawerTab = 'cv' | 'qa' | 'prep';

function stageToneClass(stage: ApplicationStage): string {
  return getStageTone(stage === 'needs_1click' ? 'needs_1_click' : stage).className;
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function fileSlug(app: AppliedApplication): string {
  return app.company.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'tailored';
}

function formatPacketText(app: AppliedApplication): string {
  const pkt = app.restitchedPacket;
  const diffs = pkt.bulletDiffs.map((d, i) => `${i + 1}. [${d.experienceLabel}]\nSent: ${d.restitchedBullet}`).join('\n\n');
  return [`${app.company} — ${app.roleTitle}`, pkt.tailoredHeadline, pkt.tailoredSummary, diffs].join('\n\n');
}

async function triggerDocxDownload(app: AppliedApplication, baseCv: BaseCvProfile): Promise<void> {
  try {
    const res = await fetch('/api/public/export-docx', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ application: app, baseCv }) });
    if (res.ok) {
      saveBlob(await res.blob(), `${fileSlug(app)}-cv.docx`);
      return;
    }
  } catch { /* fallback */ }
  saveBlob(new Blob([formatPacketText(app)], { type: 'text/plain;charset=utf-8' }), `${fileSlug(app)}-packet.txt`);
}

function triggerLatexDownload(app: AppliedApplication, baseCv: BaseCvProfile, loop: ProfileLoop, vault: AnswerVault): void {
  const archetype = resolveCvArchetype(app.location, 'auto').id;
  const theme = 'classic_engineering';
  const tex = compileLatexCv({ baseCv, loop, packet: app.restitchedPacket, archetype, theme, vault });
  saveBlob(new Blob([tex], { type: 'application/x-tex;charset=utf-8' }), `${fileSlug(app)}-cv.tex`);
}

interface DrawerAtsInfo {
  score: number;
  isSnapshot: boolean;
}

function DrawerHeader(props: {
  app: AppliedApplication;
  baseCv: BaseCvProfile;
  loop: ProfileLoop;
  vault: AnswerVault;
  ats: DrawerAtsInfo;
  closeRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}): ReactElement {
  const atsTone = props.ats.score >= 85 ? 'border-emerald/30 bg-emerald-tint text-emerald' : 'border-amber/40 bg-amber-tint text-amber';
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-cobalt">{props.app.loopName}</span>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stageToneClass(props.app.stage)}`}>{getApplicationStageDisplayLabel(props.app)}</span>
          <bdi dir="ltr" className={`tabular-telemetry rounded border px-2 py-0.5 text-xs font-semibold ${getMatchTone(props.app.matchScore).className}`}>{props.app.matchScore}% match</bdi>
          <span className={`tabular-telemetry rounded border px-2 py-0.5 text-xs font-semibold ${atsTone}`}>{props.ats.isSnapshot ? 'Saved snapshot ATS ' : 'ATS '}<bdi dir="ltr">{props.ats.score}%</bdi></span>
        </div>
        <h2 id="drawer-app-title" className="mt-1.5 truncate font-sans text-lg font-semibold text-ink">{props.app.roleTitle}</h2>
        <p className="mt-0.5 text-sm text-ink-secondary">{props.app.company} · {props.app.location}</p>
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-2">
        <button type="button" onClick={() => void triggerDocxDownload(props.app, props.baseCv)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-ink hover:bg-surface-subtle">
          <Download className="h-3.5 w-3.5" aria-hidden="true" /><span>DOCX</span>
        </button>
        <button type="button" onClick={() => triggerLatexDownload(props.app, props.baseCv, props.loop, props.vault)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-ink hover:bg-surface-subtle">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" /><span>LaTeX (.tex)</span>
        </button>
        <button ref={props.closeRef} type="button" onClick={props.onClose} aria-label="Close application details" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-ink-secondary hover:bg-surface-subtle">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function CvDiffTab({ app, coverBody }: { app: AppliedApplication; coverBody: string }): ReactElement {
  const pkt = app.restitchedPacket;
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-canvas p-4">
        <p className="text-xs font-medium text-ink-tertiary">Tailored Cover Letter</p>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary">{coverBody}</p>
      </div>
      <div className="rounded-xl border border-border bg-canvas p-4">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />100% Grounded in Base CV Fact
        </span>
        <p className="mt-2 text-sm font-semibold text-ink">{pkt.tailoredHeadline}</p>
        <p className="mt-2 text-xs text-ink-secondary">{pkt.tailoredSummary}</p>
      </div>
      {pkt.bulletDiffs.map((diff) => (
        <div key={diff.id} className="rounded-xl border border-border bg-canvas p-4">
          <p className="text-xs font-medium text-ink">{diff.experienceLabel}</p>
          <p className="mt-2 text-sm text-ink">{diff.restitchedBullet}</p>
        </div>
      ))}
    </div>
  );
}

function ScreeningQaTab({ app }: { app: AppliedApplication }): ReactElement {
  const confirmed = isConfirmedSelfReported(app);
  return (
    <div className="space-y-3">
      {app.restitchedPacket.screeningQa.map((item) => (
        <div key={item.id} className="rounded-xl border border-border bg-canvas p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">{item.question}</p>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${item.needsHumanInput ? 'bg-amber-tint text-amber' : confirmed ? 'bg-emerald-tint text-emerald' : 'bg-cobalt-tint text-cobalt'}`}>
              {item.needsHumanInput ? 'Needs Review' : confirmed ? `Recorded · ${app.appliedAtLabel}` : 'Packet prepared'}
            </span>
          </div>
          <p className="mt-2 text-sm text-ink-secondary">{item.answer}</p>
        </div>
      ))}
    </div>
  );
}

function InterviewPrepTab({ app }: { app: AppliedApplication }): ReactElement {
  return (
    <div className="space-y-4">
      <Link
        href={`/tracker/${app.id}/prep`}
        className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover"
      >
        Open Full Prep Studio ↗
      </Link>
      <div className="rounded-xl border border-border bg-canvas p-4">
        <p className="text-xs font-medium text-ink-tertiary">Application Status Note</p>
        <p className="mt-1 text-sm text-ink">{app.latestNote}</p>
      </div>
      <div className="rounded-xl border border-border bg-canvas p-4">
        <h3 className="font-sans text-sm font-semibold text-ink">Tailored Talking Points</h3>
        <ul className="mt-3 space-y-2.5">
          {app.interviewPrepPoints.map((point) => (
            <li key={point} className="flex items-start gap-2 text-sm text-ink-secondary">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-cobalt" aria-hidden="true" /><span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const DRAWER_TABS: Array<{ id: DrawerTab; label: string }> = [
  { id: 'cv', label: 'CV Sent' },
  { id: 'qa', label: 'Screening Q&A Sent' },
  { id: 'prep', label: 'Interview Prep' },
];

function useDrawerCoverBody(
  app: AppliedApplication | null,
  loop: ProfileLoop | undefined,
  job: PortalJob | undefined,
  baseCv: BaseCvProfile,
): string {
  return useMemo(() => {
    if (!app || !loop) return '';
    if (!job) return app.restitchedPacket.tailoredSummary;
    return draftCoverAndRecruiterNote(baseCv, loop, job, app.restitchedPacket).coverLetterBody;
  }, [app, job, loop, baseCv]);
}

function useDrawerEscapeClose(app: AppliedApplication | null, onClose: () => void, closeRef: RefObject<HTMLButtonElement | null>): void {
  useEffect(() => {
    if (!app) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [app, onClose, closeRef]);
}

function DrawerTabPanel({ tab, app, coverBody }: { tab: DrawerTab; app: AppliedApplication; coverBody: string }): ReactElement {
  if (tab === 'cv') return <CvDiffTab app={app} coverBody={coverBody} />;
  if (tab === 'qa') return <ScreeningQaTab app={app} />;
  return <InterviewPrepTab app={app} />;
}

function SubmissionActionBar({ app, onRequestConfirm, onUndo }: { app: AppliedApplication; onRequestConfirm: () => void; onUndo: () => void }): ReactElement {
  const confirmed = isConfirmedSelfReported(app);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle px-5 py-2.5 text-xs">
      <span className="font-medium text-ink-secondary">
        {confirmed ? 'Recorded as submitted by you (self-reported).' : getApplicationStageDisplayLabel(app) === 'Submission unverified' ? 'Legacy record — confirm submission first to advance stages.' : 'Packet prepared — confirm submission first to advance stages.'}
      </span>
      {confirmed ? (
        <button type="button" onClick={onUndo} className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-border-strong">
          Undo submission record
        </button>
      ) : (
        <button type="button" onClick={onRequestConfirm} className="rounded-md bg-cobalt-btn px-2.5 py-1 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">
          Record submission
        </button>
      )}
    </div>
  );
}

function useDrawerAtsInfo(
  app: AppliedApplication | null,
  baseCv: BaseCvProfile,
  loop: ProfileLoop | undefined,
  job: PortalJob | undefined,
  vault: AnswerVault,
): DrawerAtsInfo {
  return useMemo(() => {
    if (!app) return { score: 0, isSnapshot: true };
    if (!job || !loop) return { score: app.restitchedPacket.atsCompatibilityScore, isSnapshot: true };
    return {
      score: restitchCvForJob(baseCv, loop, job, { vault }).atsCompatibilityScore,
      isSnapshot: false,
    };
  }, [app, baseCv, job, loop, vault]);
}

export function ApplicationDrawer({ app, onClose }: { app: AppliedApplication | null; onClose: () => void }): ReactElement | null {
  const { state, confirmExternalSubmission, undoSubmissionRecord } = useAutopilot();
  const [tab, setTab] = useState<DrawerTab>('cv');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const loop = app ? state.loops.find((item) => item.id === app.loopId) ?? state.loops[0] : undefined;
  const job = app ? state.jobs.find((item) => item.id === app.jobId) : undefined;
  const vault = state.answerVault ?? DEFAULT_ANSWER_VAULT;
  const atsInfo = useDrawerAtsInfo(app, state.baseCv, loop, job, vault);
  const coverBody = useDrawerCoverBody(app, loop, job, state.baseCv);
  useDrawerEscapeClose(app, onClose, closeRef);
  if (!app || !loop) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <button type="button" aria-label="Dismiss drawer backdrop" onClick={onClose} className="flex-1 cursor-default" />
      <div role="dialog" aria-modal="true" aria-labelledby="drawer-app-title" className="fixed inset-y-0 end-0 z-50 flex w-full max-w-2xl flex-col border-s border-border bg-surface shadow-2xl">
        <DrawerHeader app={app} baseCv={state.baseCv} loop={loop} vault={vault} ats={atsInfo} closeRef={closeRef} onClose={onClose} />
        <SubmissionActionBar app={app} onRequestConfirm={() => setConfirmOpen(true)} onUndo={() => undoSubmissionRecord(app.id)} />
        <div role="tablist" aria-label="Application packet sections" className="flex gap-2 border-b border-border px-5 pt-3">
          {DRAWER_TABS.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={`border-b-2 px-3 pb-2.5 text-sm font-medium ${tab === item.id ? 'border-cobalt text-cobalt' : 'border-transparent text-ink-secondary'}`}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          <DrawerTabPanel tab={tab} app={app} coverBody={coverBody} />
        </div>
      </div>
      <ConfirmSubmissionDialog open={confirmOpen} company={app.company} roleTitle={app.roleTitle} onCancel={() => setConfirmOpen(false)} onConfirm={() => { confirmExternalSubmission(app.id, { confirmed: true }); setConfirmOpen(false); }} />
    </div>
  );
}