'use client';

import type { CvArchetypePolicy } from '@ja/core/country';
import { verifyRestitchedBullet } from '@ja/core/tailoring';
import type { AnswerVault, BaseCvProfile, CvVisualTheme, PortalJob, RestitchedCvPacket } from '@ja/core/types';
import { Eye, EyeOff } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';

export interface PaperCvSheetProps {
  baseCv: BaseCvProfile; packet: RestitchedCvPacket; archetype: CvArchetypePolicy;
  theme: CvVisualTheme; vault: AnswerVault; job: PortalJob;
  editedSummary?: string | undefined; onEditSummary?: ((next: string | null) => void) | undefined;
  bulletOverrides?: Record<string, string> | undefined; onEditBullet?: ((bulletId: string, next: string | null) => void) | undefined;
  hiddenBulletIds?: ReadonlySet<string> | undefined; onToggleBullet?: ((bulletId: string) => void) | undefined;
  onConfirmFactSkill?: ((text: string) => void) | undefined;
}

function highlightTerms(text: string, keywords: readonly string[]): ReactNode {
  const tokens = [...new Set(keywords.map((k) => k.trim()).filter(Boolean))];
  if (tokens.length === 0) return text;
  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text.split(new RegExp(`(${escaped.join('|')})`, 'gi')).map((part, index) =>
    tokens.some((t) => t.toLowerCase() === part.toLowerCase()) ? (
      <mark key={`${part}-${index}`} className="rounded-sm bg-amber-100/90 px-0.5 text-inherit">{part}</mark>
    ) : part,
  );
}

function complianceRows(vault: AnswerVault, archetype: CvArchetypePolicy): string[] {
  const rows: string[] = [];
  if (archetype.complianceStripFields.includes('workRights') && vault.workAuthorizationSummary) rows.push(`Work rights: ${vault.workAuthorizationSummary}`);
  if (archetype.complianceStripFields.includes('noticePeriod') && vault.noticePeriodLabel) rows.push(`Notice period: ${vault.noticePeriodLabel}`);
  if (archetype.complianceStripFields.includes('cefrLanguages') && vault.cefrLanguagesSummary) rows.push(`Languages: ${vault.cefrLanguagesSummary}`);
  return rows;
}

function SheetHeader({ baseCv, packet, vault, archetype, theme }: {
  baseCv: BaseCvProfile; packet: RestitchedCvPacket; vault: AnswerVault; archetype: CvArchetypePolicy; theme: CvVisualTheme;
}): ReactElement {
  const strip = complianceRows(vault, archetype);
  const contact = [baseCv.location, vault.linkedinUrl, vault.githubUrl, vault.portfolioUrl].filter(Boolean).join(' · ');
  const nameFont = theme === 'modern_minimal' || theme === 'executive_international' ? 'font-sans' : 'font-serif';
  return (
    <header className="border-b border-zinc-200 pb-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={`${nameFont} text-lg font-semibold tracking-tight text-zinc-900`}>{baseCv.fullName}</p>
          <p className="mt-0.5 text-xs text-zinc-600">{packet.tailoredHeadline}</p>
          {contact ? <p className="mt-1 break-words text-[11px] text-zinc-500">{contact}</p> : null}
          {strip.length > 0 ? <p className="mt-2 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[10px] text-zinc-600">{strip.join(' · ')}</p> : null}
        </div>
        {archetype.allowPhoto && vault.showPhotoPlaceholder ? (
          <div className="flex size-[4.5rem] shrink-0 items-center justify-center rounded border border-dashed border-zinc-300 bg-zinc-50 text-[9px] text-zinc-500" aria-label="Regional photo slot">Photo slot</div>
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
      className="w-full rounded border border-cobalt bg-white p-1.5 text-xs leading-relaxed text-zinc-900 focus:outline-none"
    />
  );
}

function EditableBulletRow({ bulletId, text, hidden, editing, draft, unverified, keywords, onStartEdit, onDraftChange, onCommit, onCancel, onToggle, onSaveFact, onRevert }: {
  bulletId: string; text: string; hidden: boolean; editing: boolean; draft: string;
  unverified: boolean; keywords: readonly string[]; onStartEdit: () => void;
  onDraftChange: (v: string) => void; onCommit: () => void; onCancel: () => void;
  onToggle: () => void; onSaveFact: () => void; onRevert: () => void;
}): ReactElement {
  return (
    <li className="group">
      <div className="flex items-start justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          {editing ? (
            <InlineTextarea label={`Edit bullet ${bulletId}`} value={draft} onChange={onDraftChange} onCommit={onCommit} onCancel={onCancel} />
          ) : (
            <button type="button" onClick={onStartEdit} className={`w-full cursor-text rounded-sm text-start text-xs leading-relaxed transition-colors hover:bg-zinc-50 ${hidden ? 'text-zinc-400 line-through opacity-60' : 'text-zinc-700'}`}>
              {highlightTerms(text, keywords)}
            </button>
          )}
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

function omitKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record };
  delete next[key];
  return next;
}

function useSheetEditController(props: PaperCvSheetProps) {
  const [localSummary, setLocalSummary] = useState<string | null>(null);
  const [localBullets, setLocalBullets] = useState<Record<string, string>>({});
  const [localHidden, setLocalHidden] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [unverified, setUnverified] = useState<Record<string, string[]>>({});
  const summaryText = (props.editedSummary ?? localSummary) ?? props.packet.tailoredSummary;
  const overrides = props.bulletOverrides ?? localBullets;
  const hiddenIds = props.hiddenBulletIds ?? localHidden;
  const setSummary = (v: string | null): void => (props.onEditSummary ? props.onEditSummary(v) : setLocalSummary(v));
  const setBullet = (id: string, v: string | null): void => {
    if (props.onEditBullet) props.onEditBullet(id, v);
    else setLocalBullets((p) => (v === null ? omitKey(p, id) : { ...p, [id]: v }));
  };
  const toggleHidden = (id: string): void => {
    if (props.onToggleBullet) props.onToggleBullet(id);
    else setLocalHidden((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };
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

function SkillsBlock({ skills, keywords }: { skills: readonly string[]; keywords: readonly string[] }): ReactElement {
  return (
    <section className="mt-3">
      <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Technical Skills</h3>
      <p className="mt-1 text-xs leading-relaxed text-zinc-700">
        {skills.map((s, i) => <span key={s}>{i > 0 ? ' · ' : null}{highlightTerms(s, keywords)}</span>)}
      </p>
    </section>
  );
}

function ExperienceList({ baseCv, packet, keywords, ctrl }: {
  baseCv: BaseCvProfile; packet: RestitchedCvPacket; keywords: readonly string[];
  ctrl: ReturnType<typeof useSheetEditController>;
}): ReactElement {
  const rewriteMap = new Map(packet.bulletDiffs.map((d) => [d.originalBullet, d.restitchedBullet]));
  return (
    <section className="mt-3">
      <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Experience</h3>
      <ul className="mt-2 list-none space-y-3 ps-0">
        {baseCv.experiences.map((exp) => (
          <li key={exp.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-semibold text-zinc-900"><span>{exp.roleTitle}</span><span className="text-[10px] font-normal text-zinc-500">{exp.period}</span></div>
            <p className="text-[11px] italic text-zinc-600">{exp.company} — {exp.location}</p>
            <ul className="mt-1 list-disc space-y-1 ps-4 text-xs leading-relaxed text-zinc-700">
              {exp.bullets.map((bullet, idx) => {
                const id = `${exp.id}-b${idx}`;
                const text = ctrl.overrides[id] ?? rewriteMap.get(bullet) ?? bullet;
                return (
                  <EditableBulletRow key={id} bulletId={id} text={text} hidden={ctrl.hiddenIds.has(id)} editing={ctrl.editingId === id} draft={ctrl.draft} unverified={Boolean(ctrl.unverified[id])} keywords={keywords} onStartEdit={() => { ctrl.setEditingId(id); ctrl.setDraft(text); }} onDraftChange={ctrl.setDraft} onCommit={() => ctrl.commitBullet(id, bullet)} onCancel={() => ctrl.setEditingId(null)} onToggle={() => ctrl.toggleHidden(id)} onSaveFact={() => ctrl.saveFact(id, text)} onRevert={() => ctrl.revertBullet(id)} />
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PaperCvSheet(props: PaperCvSheetProps): ReactElement {
  const ctrl = useSheetEditController(props);
  const { baseCv, packet, archetype, theme, vault, job } = props;
  const keywords = [...new Set([...packet.bulletDiffs.flatMap((d) => d.matchedKeywords), ...job.requiredSkills])];
  const ratioClass = archetype.paperSize === 'letter' ? 'aspect-[8.5/11]' : 'aspect-[210/297]';
  const bodyFont = theme === 'modern_minimal' || theme === 'executive_international' ? 'font-sans' : 'font-serif';
  return (
    <div className={`${ratioClass} w-full max-w-full overflow-y-auto rounded-sm bg-white shadow-modal paper-sheet-shadow`}>
      <article className={`min-h-full rounded-sm border border-zinc-200 bg-white p-6 text-xs leading-relaxed text-zinc-900 ${bodyFont}`} aria-label={`Live CV sheet — ${archetype.label}`}>
        <SheetHeader baseCv={baseCv} packet={packet} vault={vault} archetype={archetype} theme={theme} />
        {archetype.skillsPosition === 'top' ? <SkillsBlock skills={packet.reorderedSkills} keywords={keywords} /> : null}
        {archetype.showSummary ? (
          <section className="mt-3">
            <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">{archetype.summaryHeading}</h3>
            {ctrl.editingId === 'summary' ? (
              <InlineTextarea label="Edit tailored summary" value={ctrl.draft} onChange={ctrl.setDraft} onCommit={() => { ctrl.setSummary(ctrl.draft.trim() || null); ctrl.setEditingId(null); }} onCancel={() => ctrl.setEditingId(null)} />
            ) : (
              <button type="button" onClick={() => { ctrl.setEditingId('summary'); ctrl.setDraft(ctrl.summaryText); }} className="mt-1 w-full cursor-text rounded-sm text-start text-xs leading-relaxed text-zinc-700 hover:bg-zinc-50">{ctrl.summaryText}</button>
            )}
          </section>
        ) : null}
        <ExperienceList baseCv={baseCv} packet={packet} keywords={keywords} ctrl={ctrl} />
        {archetype.skillsPosition === 'bottom' ? <SkillsBlock skills={packet.reorderedSkills} keywords={keywords} /> : null}
        <section className="mt-3"><h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Education</h3><p className="mt-1 text-xs text-zinc-700">{baseCv.education}</p></section>
        {archetype.showReferees ? <p className="mt-3 text-[11px] text-zinc-600">Referees: Available upon request</p> : null}
      </article>
    </div>
  );
}
