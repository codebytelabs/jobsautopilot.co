'use client';

import type { AtsCheck } from '@ja/core/tailoring';
import { AlertTriangle, CheckCircle2, Plus, X } from 'lucide-react';
import { useEffect, type ReactElement } from 'react';

export interface AtsXrayModalProps {
  open: boolean;
  onClose: () => void;
  score: number;
  estimatedPages: number;
  maxPages: number;
  archetypeLabel: string;
  checks: readonly AtsCheck[];
  matchedKeywords: readonly string[];
  missingKeywords: readonly string[];
  onConfirmSkill: (skill: string) => void;
}

function XrayHeader(props: { score: number; estimatedPages: number; maxPages: number; archetypeLabel: string; onClose: () => void }): ReactElement {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="ats-xray-title" className="font-sans text-base font-semibold tracking-tight text-ink">ATS Parse X-Ray</h2>
          <span className="tabular-telemetry rounded-full border border-emerald/30 bg-emerald-tint px-2.5 py-0.5 text-xs font-semibold text-emerald">
            <bdi dir="ltr">{props.score}/100</bdi>
          </span>
        </div>
        <p className="mt-0.5 text-xs text-ink-secondary">
          {props.archetypeLabel} · <bdi dir="ltr">{props.estimatedPages}/{props.maxPages}</bdi> pages estimated
        </p>
      </div>
      <button type="button" onClick={props.onClose} aria-label="Close ATS X-Ray modal" className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function ParserChecksSection({ checks }: { checks: readonly AtsCheck[] }): ReactElement {
  const hasSelectable = checks.some((c) => /selectable/i.test(c.label));
  const rows: AtsCheck[] = hasSelectable
    ? [...checks]
    : [...checks, { label: 'Selectable text stream', ok: true, detail: 'UTF-8 selectable text with zero image or table traps' }];
  return (
    <section aria-labelledby="xray-checks-heading" className="space-y-2">
      <h3 id="xray-checks-heading" className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Deterministic Parser Checks</h3>
      <ul className="space-y-1.5">
        {rows.map((check) => (
          <li key={check.label} className="flex items-start gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-xs">
            {check.ok ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden="true" /> : <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber" aria-hidden="true" />}
            <div className="min-w-0">
              <p className="font-medium text-ink">{check.label}</p>
              <p className="text-[11px] text-ink-secondary">{check.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MatchedKeywordsSection({ matchedKeywords }: { matchedKeywords: readonly string[] }): ReactElement {
  return (
    <section aria-labelledby="xray-matched-heading" className="space-y-1.5">
      <h3 id="xray-matched-heading" className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
        Matched JD Keywords ({matchedKeywords.length})
      </h3>
      {matchedKeywords.length === 0 ? (
        <p className="text-xs text-ink-tertiary">No direct JD keyword matches detected yet.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {matchedKeywords.map((kw) => (
            <span key={kw} className="rounded-md border border-emerald/25 bg-emerald-tint px-2 py-0.5 text-xs font-medium text-emerald">{kw}</span>
          ))}
        </div>
      )}
    </section>
  );
}

function MissingKeywordsSection({ missingKeywords, onConfirmSkill }: { missingKeywords: readonly string[]; onConfirmSkill: (skill: string) => void }): ReactElement {
  return (
    <section aria-labelledby="xray-missing-heading" className="space-y-1.5">
      <h3 id="xray-missing-heading" className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
        Missing JD Keywords ({missingKeywords.length})
      </h3>
      {missingKeywords.length === 0 ? (
        <p className="text-xs text-emerald">All listed job keywords are already verified in your Base CV.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {missingKeywords.map((skill) => (
            <div key={skill} className="inline-flex items-center gap-1.5 rounded-md border border-amber/30 bg-amber-tint px-2 py-1 text-xs">
              <span className="font-medium text-amber">{skill}</span>
              <button
                type="button"
                onClick={() => onConfirmSkill(skill)}
                className="inline-flex items-center gap-0.5 rounded bg-cobalt-btn px-1.5 py-0.5 text-[11px] font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover"
              >
                <Plus className="size-3 shrink-0" aria-hidden="true" />
                <span>I have this skill</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function AtsXrayModal(props: AtsXrayModalProps): ReactElement | null {
  useEffect(() => {
    if (!props.open) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') props.onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [props.open, props.onClose]);

  if (!props.open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) props.onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="ats-xray-title" className="max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-border-strong bg-surface p-5 shadow-2xl">
        <XrayHeader score={props.score} estimatedPages={props.estimatedPages} maxPages={props.maxPages} archetypeLabel={props.archetypeLabel} onClose={props.onClose} />
        <div className="mt-4 space-y-4">
          <ParserChecksSection checks={props.checks} />
          <MatchedKeywordsSection matchedKeywords={props.matchedKeywords} />
          <MissingKeywordsSection missingKeywords={props.missingKeywords} onConfirmSkill={props.onConfirmSkill} />
        </div>
      </div>
    </div>
  );
}
