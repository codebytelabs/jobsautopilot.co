'use client';

import type { CvArchetypePolicy } from '@ja/core/country';
import { buildCanonicalCvDocument, verifyRestitchedBullet, type CanonicalCvDocument, type SkillCategoryGroup } from '@ja/core/tailoring';
import type { AnswerVault, BaseCvProfile, CvVisualTheme, PortalJob, RestitchedCvPacket } from '@ja/core/types';
import { Eye, EyeOff } from 'lucide-react';
import { useMemo, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { PAPER_THEME_STYLES, type PaperThemeStyleSpec } from './paper-sheet-styles';

export interface PaperCvSheetProps {
  baseCv: BaseCvProfile; packet: RestitchedCvPacket; archetype: CvArchetypePolicy;
  theme: CvVisualTheme; vault: AnswerVault; job: PortalJob;
  highlightMatches?: boolean | undefined; estimatedPages?: number | undefined;
  editedSummary?: string | undefined; onEditSummary?: ((next: string | null) => void) | undefined;
  bulletOverrides?: Record<string, string> | undefined; onEditBullet?: ((bulletId: string, next: string | null) => void) | undefined;
  hiddenBulletIds?: ReadonlySet<string> | undefined; onToggleBullet?: ((bulletId: string) => void) | undefined;
  onConfirmFactSkill?: ((text: string) => void) | undefined;
}

function highlightTerms(text: string, keywords: readonly string[], enabled: boolean): ReactNode {
  if (!enabled) return text;
  const tokens = [...new Set(keywords.map((k) => k.trim()).filter(Boolean))];
  if (tokens.length === 0) return text;
  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text.split(new RegExp(`(${escaped.join('|')})`, 'gi')).map((part, index) =>
    tokens.some((t) => t.toLowerCase() === part.toLowerCase())
      ? <mark key={`${part}-${index}`} className="rounded-sm bg-amber-100/90 px-0.5 text-inherit">{part}</mark>
      : part,
  );
}

function SectionHeading({ title, spec }: { title: string; spec: PaperThemeStyleSpec }): ReactElement {
  if (spec.ruleMode === 'flanked') {
    return (
      <div className="flex items-center gap-2">
        <span className="h-px flex-1 bg-zinc-400" aria-hidden="true" />
        <h3 className={`text-[11px] font-bold ${spec.headingColorClass}`}>{title}</h3>
        <span className="h-px flex-1 bg-zinc-400" aria-hidden="true" />
      </div>
    );
  }
  if (spec.ruleMode === 'accent-bar') {
    return <h3 className={`border-s-[3px] border-[#2563eb] border-b border-zinc-200 ps-1.5 pb-0.5 text-[11px] font-bold ${spec.headingColorClass}`}>{title}</h3>;
  }
  if (spec.ruleMode === 'partial') {
    return (
      <div className="flex items-center gap-2">
        <h3 className={`shrink-0 text-[11px] font-bold ${spec.headingColorClass}`}>{title}</h3>
        <span className="h-px flex-1 bg-[#1b365d]/35" aria-hidden="true" />
      </div>
    );
  }
  return <h3 className={`border-b border-zinc-800 pb-0.5 text-[11px] font-bold ${spec.headingColorClass}`}>{title}</h3>;
}

function SheetHeader({ doc, spec }: { doc: CanonicalCvDocument; spec: PaperThemeStyleSpec }): ReactElement {
  const { contact, complianceItems, showPhotoSlot } = doc;
  const contactBits = [contact.location, contact.email, contact.phone, contact.linkedinUrl, contact.githubUrl, contact.portfolioUrl].filter(Boolean);
  return (
    <header className={`${spec.headerBorderClass} pb-2.5 ${spec.headerAlignClass}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={`text-[19px] font-bold leading-tight tracking-tight ${spec.nameColorClass}`}>{contact.fullName}</p>
          <p className={`mt-0.5 text-[11px] font-medium ${spec.headlineColorClass}`}>{contact.headline}</p>
          {contactBits.length > 0 ? <p className="mt-1 break-words text-[10px] text-zinc-500">{contactBits.join(' · ')}</p> : null}
          {complianceItems.length > 0 ? <p className="mt-1.5 inline-block rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[9.5px] text-zinc-600">{complianceItems.join(' · ')}</p> : null}
        </div>
        {showPhotoSlot ? (
          <div className="flex size-[4.25rem] shrink-0 items-center justify-center rounded border border-dashed border-zinc-300 bg-zinc-50 text-[9px] text-zinc-500" aria-label="Regional photo slot">Photo slot</div>
        ) : null}
      </div>
    </header>
  );
}

function InlineTextarea({ label, value, onChange, onCommit, onCancel }: {
  label: string; value: string; onChange: (next: string) => void; onCommit: () => void; onCancel: () => void;
}): ReactElement {
  const skipBlur = useRef(false);
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Escape') { skipBlur.current = true; onCancel(); }
    else if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); skipBlur.current = true; onCommit(); }
  };
  return (
    <textarea
      aria-label={label} rows={2} autoFocus value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
      onBlur={() => { if (skipBlur.current) { skipBlur.current = false; return; } onCommit(); }}
      className="w-full rounded border border-cobalt bg-white p-1.5 text-[11px] leading-snug text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
    />
  );
}

function EditableBulletRow({ bulletId, text, hidden, editing, draft, unverified, keywords, highlightMatches, onStartEdit, onDraftChange, onCommit, onCancel, onToggle, onSaveFact, onRevert }: {
  bulletId: string; text: string; hidden: boolean; editing: boolean; draft: string; unverified: boolean;
  keywords: readonly string[]; highlightMatches: boolean; onStartEdit: () => void; onDraftChange: (v: string) => void;
  onCommit: () => void; onCancel: () => void; onToggle: () => void; onSaveFact: () => void; onRevert: () => void;
}): ReactElement {
  return (
    <li className="group">
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <span aria-hidden="true" className="mt-[0.42em] size-1 shrink-0 rounded-full bg-zinc-700" />
          <div className="min-w-0 flex-1">
            {editing ? (
              <InlineTextarea label={`Edit bullet ${bulletId}`} value={draft} onChange={onDraftChange} onCommit={onCommit} onCancel={onCancel} />
            ) : (
              <button type="button" onClick={onStartEdit} className={`w-full cursor-text rounded-sm text-start text-[11px] leading-snug transition-colors hover:bg-zinc-50 ${hidden ? 'text-zinc-400 line-through opacity-60' : 'text-zinc-800'}`}>
                {highlightTerms(text, keywords, highlightMatches)}
              </button>
            )}
          </div>
        </div>
        <button type="button" onClick={onToggle} aria-label={hidden ? 'Show bullet' : 'Hide bullet'} title={hidden ? 'Show bullet' : 'Hide bullet'} className={`mt-0.5 shrink-0 rounded p-0.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 ${hidden ? 'opacity-100' : 'opacity-60 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100'}`}>
          {hidden ? <EyeOff className="size-3.5" aria-hidden="true" /> : <Eye className="size-3.5" aria-hidden="true" />}
        </button>
      </div>
      {unverified && !hidden ? (
        <div className="mt-1 flex flex-wrap items-center gap-1.5 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] text-amber-900">
          <span>New fact not in Base CV —</span>
          <button type="button" onClick={onSaveFact} className="font-semibold underline hover:text-zinc-900">Save to Base CV</button>
          <button type="button" onClick={onRevert} className="font-medium underline hover:text-zinc-900">Revert</button>
        </div>
      ) : null}
    </li>
  );
}

const omitKey = <T,>(record: Record<string, T>, key: string): Record<string, T> => {
  const next = { ...record };
  delete next[key];
  return next;
};

function useSheetEditController(props: PaperCvSheetProps, docSummary?: string) {
  const [localSummary, setLocalSummary] = useState<string | null>(null);
  const [localBullets, setLocalBullets] = useState<Record<string, string>>({});
  const [localHidden, setLocalHidden] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [unverified, setUnverified] = useState<Record<string, string[]>>({});
  const summaryText = (props.editedSummary ?? localSummary) ?? docSummary ?? props.packet.tailoredSummary;
  const overrides = props.bulletOverrides ?? localBullets;
  const hiddenIds = props.hiddenBulletIds ?? localHidden;
  const setSummary = (v: string | null): void => (props.onEditSummary ? props.onEditSummary(v) : setLocalSummary(v));
  const setBullet = (id: string, v: string | null): void => (props.onEditBullet ? props.onEditBullet(id, v) : setLocalBullets((p) => (v === null ? omitKey(p, id) : { ...p, [id]: v })));
  const toggleHidden = (id: string): void => (props.onToggleBullet ? props.onToggleBullet(id) : setLocalHidden((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; }));
  const commitBullet = (id: string, original: string): void => {
    const clean = draft.trim();
    setEditingId(null);
    if (!clean || clean === original) { setBullet(id, null); setUnverified((p) => omitKey(p, id)); return; }
    setBullet(id, clean);
    const verdict = verifyRestitchedBullet(original, clean, props.baseCv);
    setUnverified((p) => (verdict.ok ? omitKey(p, id) : { ...p, [id]: verdict.failures }));
  };
  const saveFact = (id: string, text: string): void => {
    const claims = (unverified[id] ?? []).filter((f) => !f.includes(':'));
    if (claims.length > 0) claims.forEach((c) => props.onConfirmFactSkill?.(c));
    else props.onConfirmFactSkill?.(text);
    setUnverified((p) => omitKey(p, id));
  };
  const revertBullet = (id: string): void => { setBullet(id, null); setUnverified((p) => omitKey(p, id)); };
  return { summaryText, overrides, hiddenIds, editingId, draft, unverified, setEditingId, setDraft, setSummary, toggleHidden, commitBullet, saveFact, revertBullet };
}

function SkillsBlock({ groups, spec, keywords, highlightMatches }: {
  groups: readonly SkillCategoryGroup[]; spec: PaperThemeStyleSpec; keywords: readonly string[]; highlightMatches: boolean;
}): ReactElement {
  return (
    <section className={spec.compact ? 'mt-2' : 'mt-2.5'}>
      <SectionHeading title="Technical Skills" spec={spec} />
      <ul className="mt-1 list-none space-y-0.5 ps-0 text-[11px] leading-snug text-zinc-800">
        {groups.map((grp) => (
          <li key={grp.category}>
            <span className="font-semibold text-zinc-900">{grp.category}: </span>
            {grp.skills.map((skill, idx) => <span key={skill}>{idx > 0 ? ', ' : null}{highlightTerms(skill, keywords, highlightMatches)}</span>)}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ExperienceList({ doc, spec, keywords, highlightMatches, ctrl }: {
  doc: CanonicalCvDocument; spec: PaperThemeStyleSpec; keywords: readonly string[];
  highlightMatches: boolean; ctrl: ReturnType<typeof useSheetEditController>;
}): ReactElement {
  return (
    <section className={spec.compact ? 'mt-2' : 'mt-2.5'}>
      <SectionHeading title="Experience" spec={spec} />
      <ul className={`mt-1.5 list-none ps-0 ${spec.compact ? 'space-y-2' : 'space-y-2.5'}`}>
        {doc.experiences.map((exp) => (
          <li key={exp.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11.5px] font-semibold text-zinc-900">
              <span>{spec.companyFirst ? `${exp.company} — ${exp.roleTitle}` : `${exp.roleTitle} — ${exp.company}`}</span>
              <span className="text-[10px] font-normal text-zinc-600">{exp.period}</span>
            </div>
            <p className="text-[10.5px] italic text-zinc-600">{exp.location}</p>
            <ul className="mt-1 list-none space-y-1 ps-1 text-[11px] leading-snug text-zinc-800">
              {exp.bullets.map((bullet, idx) => {
                const id = `${exp.id}-b${idx}`;
                const text = ctrl.overrides[id] ?? bullet;
                return <EditableBulletRow key={id} bulletId={id} text={text} hidden={ctrl.hiddenIds.has(id)} editing={ctrl.editingId === id} draft={ctrl.draft} unverified={Boolean(ctrl.unverified[id])} keywords={keywords} highlightMatches={highlightMatches} onStartEdit={() => { ctrl.setEditingId(id); ctrl.setDraft(text); }} onDraftChange={ctrl.setDraft} onCommit={() => ctrl.commitBullet(id, bullet)} onCancel={() => ctrl.setEditingId(null)} onToggle={() => ctrl.toggleHidden(id)} onSaveFact={() => ctrl.saveFact(id, text)} onRevert={() => ctrl.revertBullet(id)} />;
              })}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PaperCvSheet(props: PaperCvSheetProps): ReactElement {
  const { baseCv, packet, archetype, theme, vault, job, highlightMatches = false, estimatedPages = 1 } = props;
  const doc = useMemo(() => buildCanonicalCvDocument({ baseCv, packet, archetype: archetype.id, theme, vault }), [archetype.id, baseCv, packet, theme, vault]);
  const ctrl = useSheetEditController(props, doc.summary);
  const spec = PAPER_THEME_STYLES[theme];
  const keywords = [...new Set([...packet.bulletDiffs.flatMap((d) => d.matchedKeywords), ...job.requiredSkills])];
  const ratioClass = doc.paperSize === 'letter' ? 'aspect-[8.5/11]' : 'aspect-[210/297]';
  return (
    <div className={`${ratioClass} mx-auto w-full max-w-[760px] rounded-sm bg-white shadow-modal paper-sheet-shadow`}>
      <article className={`min-h-full rounded-sm border border-zinc-200 bg-white ${spec.compact ? 'p-5' : 'p-6'} text-xs leading-snug text-zinc-900 ${spec.fontClass}`} aria-label={`Live CV sheet — ${doc.policy.label}`}>
        <SheetHeader doc={doc} spec={spec} />
        {doc.skillsPosition === 'top' ? <SkillsBlock groups={doc.skillGroups} spec={spec} keywords={keywords} highlightMatches={highlightMatches} /> : null}
        {doc.policy.showSummary && ctrl.summaryText ? (
          <section className={spec.compact ? 'mt-2' : 'mt-2.5'}>
            <SectionHeading title={doc.summaryHeading} spec={spec} />
            {ctrl.editingId === 'summary' ? <InlineTextarea label="Edit tailored summary" value={ctrl.draft} onChange={ctrl.setDraft} onCommit={() => { ctrl.setSummary(ctrl.draft.trim() || null); ctrl.setEditingId(null); }} onCancel={() => ctrl.setEditingId(null)} /> : <button type="button" onClick={() => { ctrl.setEditingId('summary'); ctrl.setDraft(ctrl.summaryText); }} className="mt-1 w-full cursor-text rounded-sm text-start text-[11px] leading-snug text-zinc-800 hover:bg-zinc-50">{ctrl.summaryText}</button>}
          </section>
        ) : null}
        <ExperienceList doc={doc} spec={spec} keywords={keywords} highlightMatches={highlightMatches} ctrl={ctrl} />
        {doc.skillsPosition === 'bottom' ? <SkillsBlock groups={doc.skillGroups} spec={spec} keywords={keywords} highlightMatches={highlightMatches} /> : null}
        <section className={spec.compact ? 'mt-2' : 'mt-2.5'}><SectionHeading title="Education" spec={spec} /><p className="mt-1 text-[11px] text-zinc-800">{doc.education}</p></section>
        {doc.refereesText ? <section className="mt-2"><SectionHeading title="Referees" spec={spec} /><p className="mt-1 text-[10.5px] text-zinc-700">{doc.refereesText}</p></section> : null}
        {estimatedPages > 1 ? <div className="mt-4 border-t border-dashed border-zinc-300 pt-1 text-center text-[9.5px] font-medium text-zinc-400">Page 1 / Page 2 fold (est. {estimatedPages} pages)</div> : null}
      </article>
    </div>
  );
}
