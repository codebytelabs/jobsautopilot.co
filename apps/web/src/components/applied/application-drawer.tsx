'use client';

import type { AppliedApplication, BaseCvProfile } from '@ja/core/types';
import { Download, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

type DrawerTab = 'cv' | 'qa' | 'prep';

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

function formatPacketText(app: AppliedApplication): string {
  const pkt = app.restitchedPacket;
  const diffs = pkt.bulletDiffs
    .map((d, i) => `${i + 1}. [${d.experienceLabel}]\nBefore: ${d.originalBullet}\nSent: ${d.restitchedBullet}`)
    .join('\n\n');
  const qas = pkt.screeningQa.map((q) => `Q: ${q.question}\nA: ${q.answer}`).join('\n\n');
  const prep = app.interviewPrepPoints.map((pt) => `- ${pt}`).join('\n');
  return [
    `${app.company} — ${app.roleTitle} (${app.location})`,
    `Loop: ${app.loopName} | Match: ${app.matchScore}% | ATS: ${pkt.atsCompatibilityScore}%`,
    `Headline: ${pkt.tailoredHeadline}`,
    `Summary: ${pkt.tailoredSummary}`,
    `Skills: ${pkt.reorderedSkills.join(', ')}`,
    '\n--- CV Sent (Before vs. Re-Stitched) ---\n' + diffs,
    '\n--- Screening Q&A Sent ---\n' + qas,
    '\n--- Interview Prep ---\n' + prep,
  ].join('\n');
}

async function triggerDocxDownload(app: AppliedApplication, baseCv: BaseCvProfile): Promise<void> {
  const slug = app.company.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  try {
    const res = await fetch('/api/public/export-docx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ application: app, baseCv }),
    });
    if (res.ok) {
      saveBlob(await res.blob(), `${slug || 'tailored'}-cv.docx`);
      return;
    }
  } catch {
    // Fallback cleanly to plain-text packet below.
  }
  saveBlob(new Blob([formatPacketText(app)], { type: 'text/plain;charset=utf-8' }), `${slug}-application-packet.txt`);
}

function DrawerHeader({
  app,
  baseCv,
  closeRef,
  onClose,
}: {
  app: AppliedApplication;
  baseCv: BaseCvProfile;
  closeRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}): ReactElement {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-cobalt">{app.loopName}</span>
          <bdi dir="ltr" className="tabular-telemetry rounded bg-emerald-tint px-2 py-0.5 text-xs font-semibold text-emerald">{app.matchScore}% match</bdi>
          <span className="rounded bg-surface-subtle px-2 py-0.5 text-xs text-ink-secondary">{app.atsProvider}</span>
        </div>
        <h2 id="drawer-app-title" className="mt-1.5 truncate font-sans text-lg font-semibold tracking-tight text-ink">{app.roleTitle}</h2>
        <p className="mt-0.5 text-sm text-ink-secondary">
          {app.company} · {app.location} · <bdi dir="ltr" className="tabular-telemetry">{app.salaryLabel}</bdi>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" onClick={() => void triggerDocxDownload(app, baseCv)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong">
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Download DOCX</span>
        </button>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close application details" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-ink-secondary hover:bg-surface-subtle hover:text-ink">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function CvDiffTab({ app }: { app: AppliedApplication }): ReactElement {
  const pkt = app.restitchedPacket;
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-canvas p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-ink-tertiary">Tailored Headline</span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />100% Grounded in Base CV Fact
          </span>
        </div>
        <p className="mt-1 text-sm font-semibold text-ink">{pkt.tailoredHeadline}</p>
        <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{pkt.tailoredSummary}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {pkt.reorderedSkills.slice(0, 8).map((skill) => (
            <span key={skill} className="rounded-md border border-border bg-surface px-2 py-0.5 text-xs text-ink-secondary">{skill}</span>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        {pkt.bulletDiffs.map((diff) => (
          <div key={diff.id} className="rounded-xl border border-border bg-canvas p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-ink">{diff.experienceLabel}</span>
              <span className="text-emerald">✓ {diff.groundedFactLabel}</span>
            </div>
            <p className="mt-2 text-xs text-ink-tertiary line-through">{diff.originalBullet}</p>
            <p className="mt-1.5 text-sm font-medium text-ink">{diff.restitchedBullet}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScreeningQaTab({ app }: { app: AppliedApplication }): ReactElement {
  return (
    <div className="space-y-3">
      {app.restitchedPacket.screeningQa.map((item) => (
        <div key={item.id} className="rounded-xl border border-border bg-canvas p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">{item.question}</p>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${item.needsHumanInput ? 'bg-amber-tint text-amber' : 'bg-emerald-tint text-emerald'}`}>
              {item.needsHumanInput ? 'Needs Review' : `Sent · ${app.appliedAtLabel}`}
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
      <div className="rounded-xl border border-border bg-canvas p-4">
        <p className="text-xs font-medium text-ink-tertiary">Application Status Note</p>
        <p className="mt-1 text-sm text-ink">{app.latestNote}</p>
      </div>
      <div className="rounded-xl border border-border bg-canvas p-4">
        <h3 className="font-sans text-sm font-semibold text-ink">Tailored Talking Points</h3>
        <ul className="mt-3 space-y-2.5">
          {app.interviewPrepPoints.map((point) => (
            <li key={point} className="flex items-start gap-2 text-sm text-ink-secondary">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cobalt" aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ApplicationDrawer({ app, onClose }: { app: AppliedApplication | null; onClose: () => void }): ReactElement | null {
  const { state } = useAutopilot();
  const [tab, setTab] = useState<DrawerTab>('cv');
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!app) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [app, onClose]);
  if (!app) return null;
  const tabs: Array<{ id: DrawerTab; label: string }> = [
    { id: 'cv', label: 'CV Sent' },
    { id: 'qa', label: 'Screening Q&A Sent' },
    { id: 'prep', label: 'Interview Prep' },
  ];
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <button type="button" aria-label="Dismiss drawer backdrop" onClick={onClose} className="flex-1 cursor-default" />
      <div role="dialog" aria-modal="true" aria-labelledby="drawer-app-title" className="fixed inset-y-0 end-0 z-50 flex w-full max-w-2xl flex-col border-s border-border bg-surface shadow-2xl">
        <DrawerHeader app={app} baseCv={state.baseCv} closeRef={closeRef} onClose={onClose} />
        <div role="tablist" aria-label="Application packet sections" className="flex gap-2 border-b border-border px-5 pt-3">
          {tabs.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={`border-b-2 px-3 pb-2.5 text-sm font-medium transition-colors ${tab === item.id ? 'border-cobalt text-cobalt' : 'border-transparent text-ink-secondary hover:text-ink'}`}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'cv' ? <CvDiffTab app={app} /> : tab === 'qa' ? <ScreeningQaTab app={app} /> : <InterviewPrepTab app={app} />}
        </div>
      </div>
    </div>
  );
}
