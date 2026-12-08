'use client';

import type { ActionHoldReason, AppliedApplication } from '@ja/core/types';
import { getMatchTone } from '@ja/ui';
import { ArrowUpRight, CheckCircle2, Send, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isLiveJob } from '../../lib/autopilot/live-jobs';

interface HoldMeta {
  label: string;
  pillClass: string;
  viaMode: '1click_approved' | 'browser_companion';
}

function getHoldMeta(reason: ActionHoldReason | undefined, score: number): HoldMeta {
  if (reason === 'captcha_or_login') {
    return { label: 'Captcha / Login Pause', pillClass: 'bg-amber-tint text-amber', viaMode: 'browser_companion' };
  }
  if (reason === 'portal_1click') {
    return { label: 'Portal 1-Click', pillClass: 'bg-amber-tint text-amber', viaMode: 'browser_companion' };
  }
  if (reason === 'copilot_review') {
    return { label: 'Copilot Review', pillClass: 'bg-cobalt-tint text-cobalt', viaMode: '1click_approved' };
  }
  return { label: `Dream Role ${score}%`, pillClass: 'bg-amber-tint text-amber', viaMode: '1click_approved' };
}

function HoldCardHeader({ app, meta }: { app: AppliedApplication; meta: HoldMeta }): ReactElement {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink">{app.company}</span>
          <span className="text-xs text-ink-tertiary">{app.atsProvider}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.pillClass}`}>
            {meta.label}
          </span>
        </div>
        <h3 className="mt-1 font-sans text-sm font-semibold tracking-tight text-ink">{app.roleTitle}</h3>
      </div>
      <span className={`tabular-telemetry rounded-md border px-2 py-1 text-xs font-semibold ${getMatchTone(app.matchScore).className}`}>
        <bdi dir="ltr">{app.matchScore}%</bdi> match
      </span>
    </div>
  );
}

function humanizeHoldText(text: string): string {
  return text
    .replaceAll('Paused (portal 1click)', 'Ready for 1-click fill')
    .replaceAll('Paused (captcha or login)', 'Awaiting login or check');
}

function HoldCardSnippet({ snippet }: { snippet: string }): ReactElement {
  return (
    <div className="rounded-lg border border-border bg-surface-subtle p-2.5">
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald">
        <CheckCircle2 className="size-3" aria-hidden="true" />
        <span>Re-stitched highlight · 100% Grounded in Your CV</span>
      </p>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">{humanizeHoldText(snippet)}</p>
    </div>
  );
}

function HoldCardActions({
  app,
  liveUrl,
  viaMode,
  onApprove,
}: {
  app: AppliedApplication;
  liveUrl: string | null;
  viaMode: HoldMeta['viaMode'];
  onApprove: (jobId: string, mode: '1click_approved' | 'browser_companion') => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Link href="/applications" className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-ink">
        <span>Inspect in Applied</span>
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </Link>
      {liveUrl ? (
        <div className="flex flex-wrap items-center gap-2">
          <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cobalt-btn px-3 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
            <span>Open official application</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
          <button type="button" onClick={() => onApprove(app.jobId, 'browser_companion')} className="inline-flex min-h-9 items-center rounded-lg border border-border bg-surface-subtle px-3 text-xs font-medium text-ink hover:border-border-strong">
            I submitted it
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => onApprove(app.jobId, viaMode)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cobalt-btn px-3 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          <Send className="size-3.5" aria-hidden="true" />
          <span>Approve &amp; Mark Ready</span>
        </button>
      )}
    </div>
  );
}

function HoldApplicationCard({
  app,
  liveUrl,
  onApprove,
}: {
  app: AppliedApplication;
  liveUrl: string | null;
  onApprove: (jobId: string, mode: '1click_approved' | 'browser_companion') => void;
}): ReactElement {
  const meta = getHoldMeta(app.holdReason, app.matchScore);
  const bulletSnippet = app.restitchedPacket.bulletDiffs[0]?.restitchedBullet ?? app.latestNote;

  return (
    <article className="space-y-3 rounded-xl border border-border bg-canvas p-4 hover:border-border-strong">
      <HoldCardHeader app={app} meta={meta} />
      <HoldCardSnippet snippet={bulletSnippet} />
      <HoldCardActions app={app} liveUrl={liveUrl} viaMode={meta.viaMode} onApprove={onApprove} />
    </article>
  );
}

export function ActionHoldTray(): ReactElement {
  const { state, applyOrApproveJob } = useAutopilot();
  const heldItems = state.applications.filter((app) => app.stage === 'needs_1click');
  const liveUrlFor = (jobId: string): string | null => {
    const job = state.jobs.find((j) => j.id === jobId);
    return job && isLiveJob(job) ? job.sourceUrl : null;
  };

  return (
    <section
      aria-label="Needs your 1-click action"
      className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4"
    >
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="size-4 text-amber" aria-hidden="true" />
          <h2 className="font-sans text-base font-semibold tracking-tight text-ink">
            Needs Your 1-Click Action
          </h2>
        </div>
        <span className="rounded-full bg-amber-tint px-2.5 py-0.5 text-xs font-semibold text-amber tabular-telemetry">
          <bdi dir="ltr">{heldItems.length}</bdi> held
        </span>
      </header>
      {heldItems.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle p-4 text-xs text-ink-secondary">
          <CheckCircle2 className="size-4 text-emerald" aria-hidden="true" />
          <span>All caught up — no dream roles or portal gates awaiting sign-off.</span>
        </div>
      ) : (
        <div className="space-y-3">
          {heldItems.map((app) => (
            <HoldApplicationCard key={app.id} app={app} liveUrl={liveUrlFor(app.jobId)} onApprove={applyOrApproveJob} />
          ))}
        </div>
      )}
    </section>
  );
}
