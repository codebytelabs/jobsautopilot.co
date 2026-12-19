'use client';

import { detectEchoTraps, type EchoTrapReport, type TailorMode } from '@ja/core/tailoring';
import type { BaseCvProfile, PortalJob, ProfileLoop, RestitchedBulletDiff, RestitchedCvPacket } from '@ja/core/types';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';

export interface InlineDiffPanelProps {
  baseCv: BaseCvProfile;
  loop: ProfileLoop;
  job: PortalJob;
  packet: RestitchedCvPacket;
  onApplyTailoredPacket: (packet: RestitchedCvPacket) => void;
  disabled?: boolean | undefined;
}

interface TailorRunMeta {
  mode: TailorMode;
  revertedCount: number;
}

function TailorStatusBadges({ meta }: { meta: TailorRunMeta | null }): ReactElement | null {
  if (!meta) return null;
  const modeTone =
    meta.mode === 'llm_verified'
      ? 'border-emerald-border bg-emerald-tint text-emerald'
      : 'border-cobalt-border bg-cobalt-tint text-cobalt';
  const modeLabel = meta.mode === 'llm_verified' ? 'LLM Verified' : 'Deterministic Verified';
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${modeTone}`}>{modeLabel}</span>
      <span className="tabular-telemetry rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] text-ink-secondary">
        Reverted: {meta.revertedCount}
      </span>
    </div>
  );
}

function DiffRow({ diff, index }: { diff: RestitchedBulletDiff; index: number }): ReactElement {
  const factTag = `F-${String(index + 1).padStart(3, '0')}`;
  return (
    <article className="space-y-2 rounded-lg border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-ink">{diff.experienceLabel}</span>
        <span className="inline-flex items-center gap-1 rounded border border-emerald-border bg-emerald-tint px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald">
          <span>[{factTag}]</span>
          <span>{diff.groundedFactLabel}</span>
        </span>
      </div>
      <div className="space-y-1.5">
        <div className="border-s-2 border-s-border ps-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-tertiary">Before</span>
          <p className="text-xs leading-relaxed text-ink-secondary line-through">{diff.originalBullet}</p>
        </div>
        <div className="border-s-2 border-s-emerald ps-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald">After</span>
          <p className="text-xs font-medium leading-relaxed text-emerald">{diff.restitchedBullet}</p>
        </div>
      </div>
      {diff.matchedKeywords.length > 0 ? (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {diff.matchedKeywords.map((kw) => (
            <span key={kw} className="rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] text-ink-secondary">
              {kw}
            </span>
          ))}
        </div>
      ) : null}
    </article>
  );
}

async function requestAiPolish(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
): Promise<{ packet: RestitchedCvPacket; mode: TailorMode; revertedCount: number } | null> {
  const res = await fetch('/api/public/tailor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ baseCv, loop, job }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    ok?: boolean;
    packet?: RestitchedCvPacket;
    mode?: TailorMode;
    revertedCount?: number;
  };
  if (!data.ok || !data.packet || !data.mode) return null;
  return { packet: data.packet, mode: data.mode, revertedCount: data.revertedCount ?? 0 };
}

function HumanVoiceBadge({ report }: { report: EchoTrapReport }): ReactElement {
  const [open, setOpen] = useState(false);
  const hits = [...report.phraseLifts, ...report.voiceAndAiTells];
  if (report.clean) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-border bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald" title="Echo-Trap & Human Voice Check">
        <CheckCircle2 className="size-3" aria-hidden="true" />
        <span>{report.summaryLabel}</span>
      </span>
    );
  }
  return (
    <div className="space-y-1">
      <button type="button" onClick={() => setOpen((prev) => !prev)} aria-expanded={open} className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
        <AlertTriangle className="size-3" aria-hidden="true" />
        <span>{report.summaryLabel}</span>
        {open ? <ChevronUp className="size-3" aria-hidden="true" /> : <ChevronDown className="size-3" aria-hidden="true" />}
      </button>
      {open ? (
        <ul className="space-y-1 rounded border border-amber-500/20 bg-surface-subtle p-2 text-[11px] text-ink-secondary">
          {hits.map((hit, idx) => (
            <li key={`${hit.kind}-${hit.phrase}-${idx}`}>
              <span className="font-semibold text-amber-800 dark:text-amber-200">&ldquo;{hit.phrase}&rdquo;</span>
              {' \u2014 '}{hit.suggestion}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PolishHeader({ count, meta, echoReport, busy, disabled, onRun }: {
  count: number; meta: TailorRunMeta | null; echoReport: EchoTrapReport; busy: boolean; disabled: boolean; onRun: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface p-3">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-ink">Fact-Locked Provenance ({count} bullets)</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <TailorStatusBadges meta={meta} />
          <HumanVoiceBadge report={echoReport} />
        </div>
      </div>
      <button
        type="button" disabled={disabled || busy} onClick={onRun}
        className="inline-flex items-center gap-1.5 rounded-md bg-cobalt-btn px-3 py-1.5 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover disabled:opacity-50"
      >
        <Sparkles className="size-3.5" aria-hidden="true" />
        <span>{busy ? 'Polishing...' : 'Re-run AI Polish'}</span>
      </button>
    </div>
  );
}

function DiffListBody({ diffs }: { diffs: readonly RestitchedBulletDiff[] }): ReactElement {
  if (diffs.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface p-3 text-xs text-ink-secondary">
        No tailored bullet diffs yet for this role. Click any bullet in Paper Preview to edit inline.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {diffs.map((diff, index) => <DiffRow key={diff.id} diff={diff} index={index} />)}
    </div>
  );
}

export function InlineDiffPanel({
  baseCv, loop, job, packet, onApplyTailoredPacket, disabled = false,
}: InlineDiffPanelProps): ReactElement {
  const [busy, setBusy] = useState(false);
  const [meta, setMeta] = useState<TailorRunMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const echoReport = useMemo(
    () =>
      detectEchoTraps({
        draftText: packet.bulletDiffs.map((b) => b.restitchedBullet).join('\n'),
        postingText: `${job.title} ${job.descriptionSummary}`,
        hardKeywords: [job.title, ...job.requiredSkills],
      }),
    [packet.bulletDiffs, job.title, job.descriptionSummary, job.requiredSkills],
  );

  const onRunPolish = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const result = await requestAiPolish(baseCv, loop, job);
      if (!result) { setError('Unable to run fact-locked polish right now.'); return; }
      onApplyTailoredPacket(result.packet);
      setMeta({ mode: result.mode, revertedCount: result.revertedCount });
    } catch { setError('Network error while polishing bullets.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-3">
      <PolishHeader count={packet.bulletDiffs.length} meta={meta} echoReport={echoReport} busy={busy} disabled={disabled} onRun={() => void onRunPolish()} />
      {error ? <p className="text-xs text-crimson">{error}</p> : null}
      <DiffListBody diffs={packet.bulletDiffs} />
    </div>
  );
}
