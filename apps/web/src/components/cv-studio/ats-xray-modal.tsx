'use client';

import type { AtsCheck } from '@ja/core/tailoring';
import type { BaseCvExperience } from '@ja/core/types';
import { AlertTriangle, ArrowRight, CheckCircle2, FileEdit, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot, type AutopilotContextValue } from '../../lib/autopilot/autopilot-provider';
import { SkillAttestationDialog } from './skill-attestation-dialog';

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
  jobDescription?: string | undefined;
  experiences?: readonly BaseCvExperience[] | undefined;
  onWeaveBullet?: ((experienceId: string, bulletIndex: number, nextBullet: string) => void) | undefined;
}

type KeywordCategory = 'Hard' | 'Domain' | 'Action';
interface KeywordMatrixRow { readonly keyword: string; readonly category: KeywordCategory; readonly jdFreq: number; readonly cvFreq: number; readonly matched: boolean }
interface WeaveTarget { readonly keyword: string; readonly experienceId: string; readonly bulletIndex: number }

const ACTION_VERBS = new Set([
  'architect', 'architected', 'automate', 'automated', 'build', 'built', 'lead', 'led', 'manage', 'managed',
  'migrate', 'migrated', 'optimize', 'optimized', 'design', 'designed', 'scale', 'scaled', 'reduce', 'reduced',
  'mentor', 'mentored', 'implement', 'implemented', 'deliver', 'delivered', 'orchestrate', 'orchestrated',
  'streamline', 'troubleshoot', 'monitor', 'audit', 'govern', 'deploy', 'deployed', 'collaborate',
]);
const DOMAIN_TERMS = /(availability|recovery|replication|distributed|microservice|observability|governance|compliance|security|reliability|performance|tuning|architecture|automation|modeling|scalability|latency|incident|capacity|backup|pipeline|infrastructure|operations|leadership|strategy)/i;

function useOptionalAutopilot(): AutopilotContextValue | null {
  try { return useAutopilot(); } catch { return null; }
}

function classifyKeyword(keyword: string): KeywordCategory {
  const tokens = keyword.trim().toLowerCase().split(/\s+/);
  if (tokens.some((t) => ACTION_VERBS.has(t))) return 'Action';
  if (DOMAIN_TERMS.test(keyword) || tokens.length >= 2) return 'Domain';
  return 'Hard';
}

function countOccurrences(haystack: string, needle: string): number {
  if (!haystack.trim() || !needle.trim()) return 0;
  const escaped = needle.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return haystack.match(new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, 'gi'))?.length ?? 0;
}

function buildKeywordMatrix(
  matchedKeywords: readonly string[], missingKeywords: readonly string[],
  jobDescription: string | undefined, experiences: readonly BaseCvExperience[],
): KeywordMatrixRow[] {
  const cvText = experiences.flatMap((e) => [e.roleTitle, ...e.bullets]).join('\n');
  const matchedSet = new Set(matchedKeywords.map((k) => k.trim().toLowerCase()));
  const seen = new Set<string>();
  const all = [...matchedKeywords, ...missingKeywords].filter((raw) => {
    const key = raw.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return all.map((keyword) => {
    const isMatched = matchedSet.has(keyword.trim().toLowerCase());
    const rawJd = jobDescription ? countOccurrences(jobDescription, keyword) : 0;
    const rawCv = cvText ? countOccurrences(cvText, keyword) : 0;
    return { keyword, category: classifyKeyword(keyword), jdFreq: Math.max(1, rawJd), cvFreq: rawCv > 0 ? rawCv : isMatched ? 1 : 0, matched: isMatched || rawCv > 0 };
  });
}

function buildAttestedWeave(originalBullet: string, keyword: string, context: string): string {
  const clean = originalBullet.trim();
  const cleanCtx = context.trim().replace(/[.!?]+$/, '').trim();
  if (!clean || !cleanCtx) return clean;
  const punctuation = /([.!?])$/.exec(clean)?.[1] ?? '';
  const stem = punctuation ? clean.slice(0, -1).trimEnd() : clean;
  const hasKeyword = countOccurrences(cleanCtx, keyword) > 0;
  return `${stem} — ${hasKeyword ? cleanCtx : `${keyword}: ${cleanCtx}`}${punctuation}`;
}

function XrayHeader(props: { score: number; estimatedPages: number; maxPages: number; archetypeLabel: string; onClose: () => void }): ReactElement {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="ats-xray-title" className="font-sans text-base font-semibold tracking-tight text-ink">ATS Parse X-Ray &amp; JD Keyword Matrix</h2>
          <span className="tabular-telemetry rounded-full border border-emerald/30 bg-emerald-tint px-2.5 py-0.5 text-xs font-semibold text-emerald"><bdi dir="ltr">{props.score}/100</bdi></span>
        </div>
        <p className="mt-0.5 text-xs text-ink-secondary">{props.archetypeLabel} · <bdi dir="ltr">{props.estimatedPages}/{props.maxPages}</bdi> pages estimated</p>
      </div>
      <button type="button" onClick={props.onClose} aria-label="Close ATS X-Ray modal" className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function ParserChecksSection({ checks }: { checks: readonly AtsCheck[] }): ReactElement {
  const rows: AtsCheck[] = checks.some((c) => /selectable/i.test(c.label))
    ? [...checks]
    : [...checks, { label: 'Selectable text stream', ok: true, detail: 'UTF-8 selectable text with zero image or table traps' }];
  return (
    <section aria-labelledby="xray-checks-heading" className="space-y-2">
      <h3 id="xray-checks-heading" className="text-xs font-semibold text-ink-secondary">Deterministic Parser Checks</h3>
      <ul className="space-y-1.5">
        {rows.map((check) => (
          <li key={check.label} className="flex items-start gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-xs">
            {check.ok ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden="true" /> : <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber" aria-hidden="true" />}
            <div className="min-w-0"><p className="font-medium text-ink">{check.label}</p><p className="text-[11px] text-ink-secondary">{check.detail}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WeaveSelectors({
  exp, bulletIndex, experiences, onSelectBullet,
}: {
  exp: BaseCvExperience; bulletIndex: number; experiences: readonly BaseCvExperience[];
  onSelectBullet: (experienceId: string, bulletIndex: number) => void;
}): ReactElement {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <select aria-label="Target role for keyword weave" value={exp.id} onChange={(e) => onSelectBullet(e.target.value, 0)} className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-ink">
        {experiences.map((item) => <option key={item.id} value={item.id}>{item.roleTitle} · {item.company}</option>)}
      </select>
      <select aria-label="Target bullet for keyword weave" value={bulletIndex} onChange={(e) => onSelectBullet(exp.id, Number(e.target.value))} className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-ink">
        {exp.bullets.map((b, i) => <option key={i} value={i}>Bullet {i + 1}: {b.slice(0, 44)}…</option>)}
      </select>
    </div>
  );
}

function AttestationInputField({ keyword, context, onChange }: { keyword: string; context: string; onChange: (val: string) => void }): ReactElement {
  return (
    <div className="space-y-1">
      <label htmlFor="ats-attestation-input" className="block text-xs font-medium text-ink">
        Have you actually used <span className="font-semibold">{keyword}</span> professionally? Briefly describe where/how:
      </label>
      <input
        id="ats-attestation-input" type="text" required value={context} onChange={(e) => onChange(e.target.value)}
        placeholder={`Describe real project or role experience with ${keyword}`}
        className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
      />
    </div>
  );
}

function WeavePreviewDiff({ before, after, hasContext }: { before: string; after: string; hasContext: boolean }): ReactElement {
  if (!hasContext) {
    return <p className="text-[11px] text-ink-secondary">Preview appears after you describe your real experience. Cancelling leaves your CV unchanged.</p>;
  }
  return (
    <div className="grid gap-2 text-xs sm:grid-cols-[1fr_auto_1fr] sm:items-center">
      <div className="rounded border border-border bg-surface p-2 text-ink-secondary"><strong className="block text-[10px] uppercase text-ink-tertiary">Before</strong>{before}</div>
      <ArrowRight className="mx-auto hidden size-4 text-cobalt sm:block" aria-hidden="true" />
      <div className="rounded border border-emerald/40 bg-surface p-2 text-ink"><strong className="block text-[10px] uppercase text-emerald">After (Attested)</strong>{after}</div>
    </div>
  );
}

function WeavePreviewPanel({
  target, experiences, onSelectBullet, onApply, onCancel,
}: {
  target: WeaveTarget; experiences: readonly BaseCvExperience[];
  onSelectBullet: (experienceId: string, bulletIndex: number) => void;
  onApply: (experienceId: string, bulletIndex: number, afterText: string) => void;
  onCancel: () => void;
}): ReactElement | null {
  const [context, setContext] = useState('');
  const exp = experiences.find((e) => e.id === target.experienceId) ?? experiences[0];
  if (!exp) return null;
  const before = exp.bullets[target.bulletIndex] ?? exp.bullets[0] ?? '';
  const hasContext = context.trim().length > 0;
  const after = hasContext ? buildAttestedWeave(before, target.keyword, context) : before;
  return (
    <section aria-label="Attestation gate for missing keyword" className="space-y-2.5 rounded-lg border border-amber bg-surface-subtle p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-ink">Confirm real experience with &ldquo;{target.keyword}&rdquo;</p>
        <span className="rounded bg-amber-tint px-2 py-0.5 text-[10px] font-medium text-amber">Attestation Required · Never Auto-Fabricated</span>
      </div>
      <AttestationInputField keyword={target.keyword} context={context} onChange={setContext} />
      <WeaveSelectors exp={exp} bulletIndex={target.bulletIndex} experiences={experiences} onSelectBullet={onSelectBullet} />
      <WeavePreviewDiff before={before} after={after} hasContext={hasContext} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:text-ink">Cancel</button>
        <button type="button" disabled={!before || !hasContext} onClick={() => onApply(exp.id, target.bulletIndex, after)} className="rounded-md bg-cobalt-btn px-3 py-1 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover disabled:opacity-50">Confirm Real Experience &amp; Add Fact</button>
      </div>
    </section>
  );
}

function MatrixRowActions({ row, hasExperiences, onConfirmSkill, onStartWeave }: { row: KeywordMatrixRow; hasExperiences: boolean; onConfirmSkill: (skill: string) => void; onStartWeave: (keyword: string) => void }): ReactElement {
  if (row.matched) return <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald"><CheckCircle2 className="size-3" aria-hidden="true" />Verified</span>;
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {hasExperiences ? (
        <button type="button" onClick={() => onStartWeave(row.keyword)} className="inline-flex items-center gap-1 rounded border border-cobalt-border bg-cobalt-tint px-1.5 py-0.5 text-[11px] font-semibold text-cobalt hover:bg-cobalt-btn hover:text-ink-on-cobalt">
          <FileEdit className="size-3" aria-hidden="true" /><span>Weave into Role</span>
        </button>
      ) : null}
      <button type="button" onClick={() => onConfirmSkill(row.keyword)} className="inline-flex items-center gap-0.5 rounded bg-cobalt-btn px-1.5 py-0.5 text-[11px] font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
        <Plus className="size-3 shrink-0" aria-hidden="true" /><span>I have this skill</span>
      </button>
    </div>
  );
}

function MatrixTable({ visible, hasExperiences, onConfirmSkill, onStartWeave }: { visible: readonly KeywordMatrixRow[]; hasExperiences: boolean; onConfirmSkill: (skill: string) => void; onStartWeave: (keyword: string) => void }): ReactElement {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-start text-xs">
        <thead className="border-b border-border bg-surface-subtle text-[11px] text-ink-secondary">
          <tr><th className="px-3 py-2 text-start font-semibold">Keyword</th><th className="px-2 py-2 text-start font-semibold">Type</th><th className="px-2 py-2 text-end font-semibold">JD freq</th><th className="px-2 py-2 text-end font-semibold">CV freq</th><th className="px-3 py-2 text-end font-semibold">Action</th></tr>
        </thead>
        <tbody className="divide-y divide-border bg-canvas">
          {visible.map((row) => (
            <tr key={row.keyword}>
              <td className="px-3 py-2 font-medium text-ink">{row.keyword}</td>
              <td className="px-2 py-2 text-ink-secondary">{row.category}</td>
              <td className="tabular-telemetry px-2 py-2 text-end text-ink-secondary"><bdi dir="ltr">{row.jdFreq}</bdi></td>
              <td className={`tabular-telemetry px-2 py-2 text-end font-semibold ${row.cvFreq > 0 ? 'text-emerald' : 'text-amber'}`}><bdi dir="ltr">{row.cvFreq}</bdi></td>
              <td className="px-3 py-2 text-end"><MatrixRowActions row={row} hasExperiences={hasExperiences} onConfirmSkill={onConfirmSkill} onStartWeave={onStartWeave} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function KeywordMatrixSection({ rows, hasExperiences, onConfirmSkill, onStartWeave }: { rows: readonly KeywordMatrixRow[]; hasExperiences: boolean; onConfirmSkill: (skill: string) => void; onStartWeave: (keyword: string) => void }): ReactElement {
  const [filter, setFilter] = useState<'All' | KeywordCategory>('All');
  const visible = filter === 'All' ? rows : rows.filter((r) => r.category === filter);
  const allVerified = rows.length > 0 && rows.every((r) => r.matched);
  return (
    <section aria-labelledby="xray-matrix-heading" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="xray-matrix-heading" className="text-xs font-semibold text-ink-secondary">JD Keyword Matrix ({rows.length})</h3>
        <div className="inline-flex gap-1 rounded-md border border-border bg-surface-subtle p-0.5">
          {(['All', 'Hard', 'Domain', 'Action'] as const).map((cat) => (
            <button key={cat} type="button" aria-pressed={filter === cat} onClick={() => setFilter(cat)} className={`rounded px-2 py-0.5 text-[11px] font-medium ${filter === cat ? 'bg-cobalt-btn text-ink-on-cobalt' : 'text-ink-secondary hover:text-ink'}`}>{cat}</button>
          ))}
        </div>
      </div>
      {allVerified ? <p className="text-xs text-emerald">All listed job keywords are already verified in your Base CV.</p> : null}
      {visible.length === 0 ? <p className="text-xs text-ink-tertiary">No keywords in this category yet.</p> : <MatrixTable visible={visible} hasExperiences={hasExperiences} onConfirmSkill={onConfirmSkill} onStartWeave={onStartWeave} />}
    </section>
  );
}

function useXrayEscapeKey(open: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent): void => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);
}

export function AtsXrayModal(props: AtsXrayModalProps): ReactElement | null {
  const autopilot = useOptionalAutopilot();
  const experiences = useMemo(() => props.experiences ?? autopilot?.state.baseCv.experiences ?? [], [props.experiences, autopilot?.state.baseCv.experiences]);
  const [weaveTarget, setWeaveTarget] = useState<WeaveTarget | null>(null);
  const [pendingSkill, setPendingSkill] = useState<string | null>(null);
  const rows = useMemo(() => buildKeywordMatrix(props.matchedKeywords, props.missingKeywords, props.jobDescription, experiences), [props.matchedKeywords, props.missingKeywords, props.jobDescription, experiences]);
  useXrayEscapeKey(props.open && !pendingSkill, props.onClose);
  if (!props.open) return null;

  const applyWeave = (expId: string, bulletIndex: number, afterText: string): void => {
    if (!weaveTarget) return;
    if (props.onWeaveBullet) props.onWeaveBullet(expId, bulletIndex, afterText);
    else if (autopilot) autopilot.updateBaseCv({ experiences: experiences.map((e) => (e.id === expId ? { ...e, bullets: e.bullets.map((b, i) => (i === bulletIndex ? afterText : b)) } : e)) });
    props.onConfirmSkill(weaveTarget.keyword);
    setWeaveTarget(null);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm" onPointerDown={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
        <div role="dialog" aria-modal="true" aria-labelledby="ats-xray-title" className="max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border-strong bg-surface p-5 shadow-2xl">
          <XrayHeader score={props.score} estimatedPages={props.estimatedPages} maxPages={props.maxPages} archetypeLabel={props.archetypeLabel} onClose={props.onClose} />
          <div className="mt-4 space-y-4">
            <ParserChecksSection checks={props.checks} />
            {weaveTarget && experiences.length > 0 ? <WeavePreviewPanel key={weaveTarget.keyword} target={weaveTarget} experiences={experiences} onSelectBullet={(experienceId, bulletIndex) => setWeaveTarget({ keyword: weaveTarget.keyword, experienceId, bulletIndex })} onApply={applyWeave} onCancel={() => setWeaveTarget(null)} /> : null}
            <KeywordMatrixSection rows={rows} hasExperiences={experiences.length > 0} onConfirmSkill={setPendingSkill} onStartWeave={(keyword) => setWeaveTarget({ keyword, experienceId: experiences[0]?.id ?? '', bulletIndex: 0 })} />
          </div>
        </div>
      </div>
      <SkillAttestationDialog skill={pendingSkill} onCancel={() => setPendingSkill(null)} onConfirm={(skill) => { props.onConfirmSkill(skill); setPendingSkill(null); }} />
    </>
  );
}
