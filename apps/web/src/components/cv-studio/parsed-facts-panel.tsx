'use client';

import {
  upgradeBaseCvToV2,
  type BaseCvProfile,
  type CvExperienceV2,
  type CvProfileV2,
  type CvUnmappedBlock,
} from '@ja/core/types';
import { AlertTriangle, CheckCircle2, FileSearch, PencilLine } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';

type AssignTarget = 'summary' | 'bullet' | 'skill' | 'certification' | 'language' | 'education' | 'project';

const ASSIGN_TARGETS: Array<{ id: AssignTarget; label: string }> = [
  { id: 'summary', label: 'Summary' },
  { id: 'bullet', label: 'Experience Bullet' },
  { id: 'skill', label: 'Skill' },
  { id: 'certification', label: 'Cert' },
  { id: 'language', label: 'Language' },
  { id: 'education', label: 'Education' },
  { id: 'project', label: 'Project' },
];

const TIER_LABELS: Record<CvProfileV2['extractionAudit']['tierUsed'], string> = {
  tier1: 'Tier 1 Deterministic',
  tier2: 'Tier 2 AI Verified',
  manual: 'Manual Profile',
};

const uid = (prefix: string): string => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const countWords = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

function assignBlockToExperiences(experiences: readonly CvExperienceV2[], block: CvUnmappedBlock, targetExpId: string): CvExperienceV2[] {
  const newHighlight = { id: uid('h'), text: block.text.trim(), sourceBlockId: block.id };
  if (experiences.length === 0) {
    return [{ id: uid('exp'), roleTitle: 'Experience', company: 'Imported', startDate: '', endDate: '', isCurrent: false, periodRaw: '', location: '', employmentType: '', companySummary: '', highlights: [newHighlight] }];
  }
  const idx = Math.max(0, experiences.findIndex((e) => e.id === targetExpId));
  return experiences.map((e, i) => (i === idx ? { ...e, highlights: [...e.highlights, newHighlight] } : e));
}

function applyUnmappedBlockAssignment(v2: CvProfileV2, block: CvUnmappedBlock, target: AssignTarget, targetExpId: string): CvProfileV2 {
  const clean = block.text.trim();
  const audit = v2.extractionAudit;
  const unmappedBlocks = audit.unmappedBlocks.filter((b) => b.id !== block.id);
  const mappedWordCount = Math.min(audit.rawWordCount || Infinity, audit.mappedWordCount + countWords(clean));
  const coverageRatio = audit.rawWordCount > 0 ? Math.min(1, Math.round((mappedWordCount / audit.rawWordCount) * 1000) / 1000) : 1;
  const nextAudit = { ...audit, mappedWordCount, coverageRatio, unmappedBlocks };
  if (target === 'summary') return { ...v2, summary: v2.summary ? `${v2.summary.trim()} ${clean}` : clean, extractionAudit: nextAudit };
  if (target === 'bullet') return { ...v2, experiences: assignBlockToExperiences(v2.experiences, block, targetExpId), extractionAudit: nextAudit };
  if (target === 'skill') {
    const items = clean.split(/[,;|]/).map((s) => s.trim()).filter(Boolean);
    const cats = v2.skillCategories.length > 0
      ? v2.skillCategories.map((c, idx) => (idx === 0 ? { ...c, items: [...c.items, ...items] } : c))
      : [{ id: uid('cat'), category: 'Skills', items }];
    return { ...v2, skillCategories: cats, extractionAudit: nextAudit };
  }
  if (target === 'certification') return { ...v2, certifications: [...v2.certifications, { id: uid('cert'), name: clean }], extractionAudit: nextAudit };
  if (target === 'language') {
    const m = clean.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    const entry = m?.[1] && m[2] ? { id: uid('lang'), name: m[1].trim(), proficiency: m[2].trim() } : { id: uid('lang'), name: clean };
    return { ...v2, languages: [...v2.languages, entry], extractionAudit: nextAudit };
  }
  if (target === 'education') {
    return { ...v2, education: [...v2.education, { id: uid('edu'), institution: clean, degree: '', fieldOfStudy: '', location: '', startDate: '', endDate: '', highlights: [] }], extractionAudit: nextAudit };
  }
  return { ...v2, projects: [...v2.projects, { id: uid('proj'), name: clean.slice(0, 64), highlights: [clean] }], extractionAudit: nextAudit };
}

function AuditSummaryCard({ v2, onEditSections }: { v2: CvProfileV2; onEditSections?: (() => void) | undefined }): ReactElement {
  const { extractionAudit: audit } = v2;
  const pct = Math.round(audit.coverageRatio * 100);
  const bulletCount = v2.experiences.reduce((n, e) => n + e.highlights.length, 0);
  const stats = [
    { label: 'Coverage', value: `${pct}%` },
    { label: 'Roles', value: String(v2.experiences.length) },
    { label: 'Bullets', value: String(bulletCount) },
    { label: 'Certs', value: String(v2.certifications.length) },
    { label: 'Languages', value: String(v2.languages.length) },
    { label: 'Unmapped', value: String(audit.unmappedBlocks.length) },
  ];
  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface p-4" aria-label="Extraction coverage telemetry">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileSearch className="size-4 text-cobalt" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-ink">Parsed Facts &amp; Extraction Audit</h3>
            <p className="text-[11px] text-ink-tertiary">{audit.sourceFileName || 'Master CV'} · {TIER_LABELS[audit.tierUsed]} · {audit.mappedWordCount}/{audit.rawWordCount} words mapped</p>
          </div>
        </div>
        {onEditSections ? (
          <button type="button" onClick={onEditSections} className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
            <PencilLine className="size-3.5" aria-hidden="true" />Edit Sections
          </button>
        ) : null}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-canvas px-2.5 py-1.5">
            <div className="text-[10px] font-medium text-ink-tertiary">{s.label}</div>
            <div className="tabular-telemetry text-sm font-semibold text-ink">{s.value}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function UnmappedBlockCard({ block, experiences, onAssign }: {
  block: CvUnmappedBlock; experiences: readonly CvExperienceV2[]; onAssign: (target: AssignTarget, expId: string) => void;
}): ReactElement {
  const [targetExpId, setTargetExpId] = useState(experiences[0]?.id ?? '');
  return (
    <article className="space-y-2 rounded-lg border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-medium text-ink-tertiary">Source quote · {block.id}</span>
        {block.guessedSection ? <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">Hint: {block.guessedSection}</span> : null}
      </div>
      <blockquote className="border-s-2 border-cobalt ps-2.5 text-xs leading-relaxed text-ink">{block.text}</blockquote>
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <span className="text-[11px] font-medium text-ink-secondary">Assign to Section:</span>
        {experiences.length > 1 ? (
          <select aria-label={`Target experience for ${block.id}`} value={targetExpId} onChange={(e) => setTargetExpId(e.target.value)} className="rounded border border-border bg-canvas px-2 py-0.5 text-[11px] text-ink">
            {experiences.map((exp) => <option key={exp.id} value={exp.id}>{exp.company} — {exp.roleTitle}</option>)}
          </select>
        ) : null}
        {ASSIGN_TARGETS.map((t) => (
          <button key={t.id} type="button" onClick={() => onAssign(t.id, targetExpId)} className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink transition-colors hover:border-cobalt-border hover:bg-cobalt-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt">
            {t.label}
          </button>
        ))}
      </div>
    </article>
  );
}

function ProvenanceRolesList({ v2 }: { v2: CvProfileV2 }): ReactElement {
  return (
    <section className="space-y-2" aria-label="Source quote provenance">
      <h4 className="text-xs font-semibold text-ink">Verified Role &amp; Bullet Provenance ({v2.experiences.length} roles)</h4>
      {v2.experiences.map((exp) => (
        <article key={exp.id} className="space-y-1.5 rounded-lg border border-border bg-surface p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-ink">{exp.company} — {exp.roleTitle}</span>
            <span className="tabular-telemetry text-[11px] text-ink-tertiary">{exp.periodRaw || [exp.startDate, exp.endDate].filter(Boolean).join(' – ')}</span>
          </div>
          <ul className="space-y-1 text-xs text-ink-secondary">
            {exp.highlights.map((h) => (
              <li key={h.id} className="flex items-start justify-between gap-2 rounded bg-canvas px-2 py-1">
                <span className="min-w-0 flex-1">{h.text}</span>
                {h.sourceBlockId ? <span className="shrink-0 font-mono text-[10px] text-emerald">{h.sourceBlockId}</span> : null}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}

export function ParsedFactsPanel({ baseCv, onUpdateV2, onEditSections }: {
  baseCv: BaseCvProfile; onUpdateV2: (next: CvProfileV2) => void; onEditSections?: (() => void) | undefined;
}): ReactElement {
  const v2 = useMemo(() => upgradeBaseCvToV2(baseCv), [baseCv]);
  const { unmappedBlocks, warnings } = v2.extractionAudit;
  return (
    <div className="space-y-4" aria-label="Parsed facts audit panel">
      <AuditSummaryCard v2={v2} onEditSections={onEditSections} />
      {warnings.length > 0 ? (
        <div className="space-y-1 rounded-lg border border-amber/30 bg-amber-tint p-3 text-xs text-ink">
          <div className="flex items-center gap-1.5 font-semibold"><AlertTriangle className="size-3.5 text-amber" aria-hidden="true" />Extraction Warnings</div>
          <ul className="list-disc space-y-0.5 ps-4 text-ink-secondary">{warnings.map((w, i) => <li key={`${i}-${w}`}>{w}</li>)}</ul>
        </div>
      ) : null}
      <section className="space-y-2" aria-label="Unmapped extracted blocks">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-ink">Unmapped Blocks ({unmappedBlocks.length})</h4>
          {unmappedBlocks.length === 0 ? <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald"><CheckCircle2 className="size-3.5" aria-hidden="true" />100% blocks assigned</span> : null}
        </div>
        {unmappedBlocks.map((block) => (
          <UnmappedBlockCard key={block.id} block={block} experiences={v2.experiences} onAssign={(target, expId) => onUpdateV2(applyUnmappedBlockAssignment(v2, block, target, expId))} />
        ))}
      </section>
      <ProvenanceRolesList v2={v2} />
    </div>
  );
}
