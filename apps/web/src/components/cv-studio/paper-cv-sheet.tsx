'use client';

import type { CvArchetypePolicy } from '@ja/core/country';
import { buildCanonicalCvDocument, dedupeContactParts, normalizeContactKey, verifyRestitchedBullet, type CanonicalCvDocument, type CanonicalCvExperience, type PageDensity, type SkillCategoryGroup } from '@ja/core/tailoring';
import type { AnswerVault, BaseCvProfile, CvVisualTheme, PortalJob, RestitchedCvPacket } from '@ja/core/types';
import { Eye, EyeOff } from 'lucide-react';
import { useMemo, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { computePageFoldPlan, PAPER_THEME_STYLES, type PaperThemeStyleSpec } from './paper-sheet-styles';

export interface PaperCvSheetProps {
  baseCv: BaseCvProfile; packet: RestitchedCvPacket; archetype: CvArchetypePolicy;
  theme: CvVisualTheme; vault: AnswerVault; job: PortalJob;
  highlightMatches?: boolean | undefined; estimatedPages?: number | undefined;
  pageDensity?: PageDensity | undefined;
  editedSummary?: string | undefined; onEditSummary?: ((next: string | null) => void) | undefined;
  bulletOverrides?: Record<string, string> | undefined; onEditBullet?: ((bulletId: string, next: string | null) => void) | undefined;
  hiddenBulletIds?: ReadonlySet<string> | undefined; onToggleBullet?: ((bulletId: string) => void) | undefined;
  onConfirmFactSkill?: ((text: string) => void) | undefined;
}

const toHref = (url: string): string => (/^(https?:|mailto:)/i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
const omitKey = <T,>(rec: Record<string, T>, key: string): Record<string, T> => { const n = { ...rec }; delete n[key]; return n; };

function highlightTerms(text: string, keywords: readonly string[], enabled: boolean): ReactNode {
  if (!enabled) return text;
  const tokens = [...new Set(keywords.map((k) => k.trim()).filter(Boolean))];
  if (tokens.length === 0) return text;
  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text.split(new RegExp(`(${escaped.join('|')})`, 'gi')).map((part, idx) =>
    tokens.some((t) => t.toLowerCase() === part.toLowerCase()) ? <mark key={`${part}-${idx}`} className="rounded-sm bg-amber-100/90 px-0.5 text-inherit">{part}</mark> : part,
  );
}

function SectionHeading({ title, spec }: { title: string; spec: PaperThemeStyleSpec }): ReactElement {
  if (spec.ruleMode === 'partial') {
    return <div className="flex items-center gap-2"><h3 className={`shrink-0 text-[11px] font-bold uppercase tracking-wide ${spec.headingColorClass}`}>{title}</h3><span className="h-px flex-1 bg-[#1b365d]/35" aria-hidden="true" /></div>;
  }
  const border = spec.ruleMode === 'full-harvard' ? 'border-b border-[#404040] uppercase tracking-wide' : 'border-b border-zinc-800';
  return <h3 className={`${border} pb-0.5 text-[11px] font-bold ${spec.headingColorClass}`}>{title}</h3>;
}

function SheetHeader({ doc, baseCv, spec }: { doc: CanonicalCvDocument; baseCv: BaseCvProfile; spec: PaperThemeStyleSpec }): ReactElement {
  const { contact, complianceItems, showPhotoSlot } = doc;
  const plainBits = dedupeContactParts([contact.location, contact.phone]);
  const seen = new Set([contact.email, contact.phone, contact.location, contact.linkedinUrl, contact.githubUrl, contact.portfolioUrl].filter((v): v is string => Boolean(v)).map(normalizeContactKey));
  const extraLinks = (baseCv.v2?.contact.links ?? []).filter((l) => { const k = normalizeContactKey(l.url); return Boolean(l.url.trim()) && !/^mailto:/i.test(l.url.trim()) && !seen.has(k) && Boolean(seen.add(k)); });
  const links: Array<{ label: string; href: string }> = [
    ...(contact.email ? [{ label: contact.email, href: `mailto:${contact.email}` }] : []),
    ...(contact.linkedinUrl ? [{ label: contact.linkedinUrl, href: toHref(contact.linkedinUrl) }] : []),
    ...(contact.githubUrl ? [{ label: contact.githubUrl, href: toHref(contact.githubUrl) }] : []),
    ...(contact.portfolioUrl ? [{ label: contact.portfolioUrl, href: toHref(contact.portfolioUrl) }] : []),
    ...extraLinks.map((l) => ({ label: l.label || l.url, href: toHref(l.url) })),
  ];
  return (
    <header className={`${spec.headerBorderClass} pb-2.5 ${spec.headerAlignClass}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={`${spec.nameSizeClass} font-bold leading-tight tracking-tight ${spec.nameColorClass}`}>{contact.fullName}</p>
          <p className={`mt-0.5 text-[11px] font-medium ${spec.headlineColorClass}`}>{contact.headline}</p>
          <p className="mt-1 break-words text-[10px] text-zinc-600">
            {plainBits.join(spec.contactSeparator)}
            {links.map((item, idx) => (
              <span key={`${item.href}-${idx}`}>
                {(plainBits.length > 0 || idx > 0) ? spec.contactSeparator : null}
                <a href={item.href} target={item.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer" className="underline decoration-zinc-300 underline-offset-2 hover:text-zinc-950">{item.label}</a>
              </span>
            ))}
          </p>
          {complianceItems.length > 0 ? <p className="mt-1.5 inline-block rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[9.5px] text-zinc-600">{complianceItems.join(' · ')}</p> : null}
        </div>
        {showPhotoSlot ? <div className="flex size-[4.25rem] shrink-0 items-center justify-center rounded border border-dashed border-zinc-300 bg-zinc-50 text-[9px] text-zinc-500" aria-label="Regional photo slot">Photo slot</div> : null}
      </div>
    </header>
  );
}

function InlineTextarea({ label, value, onChange, onCommit, onCancel }: {
  label: string; value: string; onChange: (next: string) => void; onCommit: () => void; onCancel: () => void;
}): ReactElement {
  const skipBlur = useRef(false);
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Escape') { skipBlur.current = true; onCancel(); }
    else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); skipBlur.current = true; onCommit(); }
  };
  return (
    <textarea aria-label={label} rows={2} autoFocus value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} onBlur={() => { if (skipBlur.current) { skipBlur.current = false; return; } onCommit(); }} className="w-full rounded border border-cobalt bg-white p-1.5 text-[11px] leading-snug text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt" />
  );
}

function EditableBulletRow(p: {
  bulletId: string; text: string; hidden: boolean; editing: boolean; draft: string; unverified: boolean;
  keywords: readonly string[]; highlightMatches: boolean; onStartEdit: () => void; onDraftChange: (v: string) => void;
  onCommit: () => void; onCancel: () => void; onToggle: () => void; onSaveFact: () => void; onRevert: () => void;
}): ReactElement {
  return (
    <li className="group">
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <span aria-hidden="true" className="mt-[0.42em] size-1 shrink-0 rounded-full bg-zinc-800" />
          <div className="min-w-0 flex-1">
            {p.editing ? <InlineTextarea label={`Edit bullet ${p.bulletId}`} value={p.draft} onChange={p.onDraftChange} onCommit={p.onCommit} onCancel={p.onCancel} /> : (
              <button type="button" onClick={p.onStartEdit} className={`w-full cursor-text rounded-sm text-start text-[11px] leading-snug transition-colors hover:bg-zinc-50 ${p.hidden ? 'text-zinc-400 line-through opacity-60' : 'text-zinc-800'}`}>
                {highlightTerms(p.text, p.keywords, p.highlightMatches)}
              </button>
            )}
          </div>
        </div>
        <button type="button" onClick={p.onToggle} aria-label={p.hidden ? 'Show bullet' : 'Hide bullet'} title={p.hidden ? 'Show bullet' : 'Hide bullet'} className={`mt-0.5 shrink-0 rounded p-0.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 ${p.hidden ? 'opacity-100' : 'opacity-60 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100'}`}>
          {p.hidden ? <EyeOff className="size-3.5" aria-hidden="true" /> : <Eye className="size-3.5" aria-hidden="true" />}
        </button>
      </div>
      {p.unverified && !p.hidden ? (
        <div className="mt-1 flex flex-wrap items-center gap-1.5 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] text-amber-900">
          <span>New fact not in Base CV —</span>
          <button type="button" onClick={p.onSaveFact} className="font-semibold underline hover:text-zinc-900">Save to Base CV</button>
          <button type="button" onClick={p.onRevert} className="font-medium underline hover:text-zinc-900">Revert</button>
        </div>
      ) : null}
    </li>
  );
}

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
    const clean = draft.trim(); setEditingId(null);
    if (!clean || clean === original) { setBullet(id, null); setUnverified((p) => omitKey(p, id)); return; }
    setBullet(id, clean);
    const verdict = verifyRestitchedBullet(original, clean, props.baseCv);
    setUnverified((p) => (verdict.ok ? omitKey(p, id) : { ...p, [id]: verdict.failures }));
  };
  const saveFact = (id: string, text: string): void => {
    const claims = (unverified[id] ?? []).filter((f) => !f.includes(':'));
    (claims.length > 0 ? claims : [text]).forEach((c) => props.onConfirmFactSkill?.(c));
    setUnverified((p) => omitKey(p, id));
  };
  const revertBullet = (id: string): void => { setBullet(id, null); setUnverified((p) => omitKey(p, id)); };
  return { summaryText, overrides, hiddenIds, editingId, draft, unverified, setEditingId, setDraft, setSummary, toggleHidden, commitBullet, saveFact, revertBullet };
}

function SkillsBlock({ groups, spec, keywords, highlightMatches, spacing }: {
  groups: readonly SkillCategoryGroup[]; spec: PaperThemeStyleSpec; keywords: readonly string[]; highlightMatches: boolean; spacing: string;
}): ReactElement {
  return (
    <section className={spacing}>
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

function ExperienceHeader({ exp, spec }: { exp: CanonicalCvExperience; spec: PaperThemeStyleSpec }): ReactElement {
  if (spec.twoLineHeader) {
    return (
      <div className="space-y-0.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11.5px] font-bold text-zinc-900">
          <span>{spec.companyUppercase ? exp.company.toUpperCase() : exp.company}</span>
          <span className="text-[10.5px] font-normal text-zinc-700">{exp.location}</span>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11px] text-zinc-800">
          <span className={spec.italicRole ? 'italic' : 'font-medium'}>{exp.roleTitle}</span>
          <span className="text-[10px] text-zinc-600">{exp.period}</span>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11.5px] font-semibold text-zinc-900">
        <span>{`${exp.roleTitle} — ${exp.company}`}</span>
        <span className="text-[10px] font-normal text-zinc-600">{exp.period}</span>
      </div>
      <p className="text-[10.5px] italic text-zinc-600">{exp.location}</p>
    </>
  );
}

function ExperienceList({ doc, spec, keywords, highlightMatches, ctrl, spacing, foldAfterIdx, foldBanner }: {
  doc: CanonicalCvDocument; spec: PaperThemeStyleSpec; keywords: readonly string[]; highlightMatches: boolean;
  ctrl: ReturnType<typeof useSheetEditController>; spacing: string; foldAfterIdx: number | null; foldBanner: ReactNode;
}): ReactElement {
  return (
    <section className={spacing}>
      <SectionHeading title={spec.companyUppercase ? 'Work Experience' : 'Experience'} spec={spec} />
      <ul className={`mt-1.5 list-none ps-0 ${spec.compact ? 'space-y-1.5' : 'space-y-2.5'}`}>
        {doc.experiences.map((exp, expIdx) => (
          <li key={exp.id}>
            <ExperienceHeader exp={exp} spec={spec} />
            <ul className={`mt-1 list-none ps-1 text-[11px] text-zinc-800 ${spec.bulletSpacingClass}`}>
              {exp.bullets.map((bullet, idx) => {
                const id = `${exp.id}-b${idx}`;
                const text = ctrl.overrides[id] ?? bullet;
                return <EditableBulletRow key={id} bulletId={id} text={text} hidden={ctrl.hiddenIds.has(id)} editing={ctrl.editingId === id} draft={ctrl.draft} unverified={Boolean(ctrl.unverified[id])} keywords={keywords} highlightMatches={highlightMatches} onStartEdit={() => { ctrl.setEditingId(id); ctrl.setDraft(text); }} onDraftChange={ctrl.setDraft} onCommit={() => ctrl.commitBullet(id, bullet)} onCancel={() => ctrl.setEditingId(null)} onToggle={() => ctrl.toggleHidden(id)} onSaveFact={() => ctrl.saveFact(id, text)} onRevert={() => ctrl.revertBullet(id)} />;
              })}
            </ul>
            {foldAfterIdx === expIdx ? foldBanner : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function EducationSection({ doc, spec, spacing }: { doc: CanonicalCvDocument; spec: PaperThemeStyleSpec; spacing: string }): ReactElement | null {
  if (!doc.educationEntries?.length && !doc.education) return null;
  return (
    <section className={spacing}>
      <SectionHeading title="Education" spec={spec} />
      {doc.educationEntries?.length ? (
        <ul className="mt-1 list-none space-y-1 ps-0 text-[11px] text-zinc-800">
          {doc.educationEntries.map((ed) => (
            <li key={ed.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 font-semibold text-zinc-900">
                <span>{spec.companyUppercase ? ed.institution.toUpperCase() : ed.institution}</span>
                <span className="text-[10px] font-normal text-zinc-600">{ed.location ?? ''}</span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[10.5px]">
                <span>{[ed.degree, ed.fieldOfStudy].filter(Boolean).join(' in ')}{ed.gpa ? ` · GPA ${ed.gpa}` : ''}</span>
                <span className="text-[10px] text-zinc-600">{ed.period ?? ''}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-[11px] text-zinc-800">{doc.education}</p>}
    </section>
  );
}

function AdditionalSections({ doc, spec, spacing }: { doc: CanonicalCvDocument; spec: PaperThemeStyleSpec; spacing: string }): ReactElement {
  return (
    <>
      {doc.certifications?.length ? <section className={spacing}><SectionHeading title="Certifications" spec={spec} /><ul className="mt-1 list-none space-y-0.5 ps-0 text-[11px] text-zinc-800">{doc.certifications.map((c) => <li key={c.id}><span className="font-semibold text-zinc-900">{c.name}</span>{c.issuer || c.date ? ` — ${[c.issuer, c.date].filter(Boolean).join(' · ')}` : ''}</li>)}</ul></section> : null}
      {doc.projects?.length ? <section className={spacing}><SectionHeading title="Projects" spec={spec} /><ul className="mt-1 list-none space-y-1 ps-0 text-[11px] text-zinc-800">{doc.projects.map((p) => <li key={p.id}><span className="font-semibold text-zinc-900">{p.name}</span>{p.role || p.date ? ` (${[p.role, p.date].filter(Boolean).join(' · ')})` : ''}{p.highlights.length > 0 ? `: ${p.highlights.join(' · ')}` : ''}</li>)}</ul></section> : null}
      {doc.awards?.length ? <section className={spacing}><SectionHeading title="Awards" spec={spec} /><ul className="mt-1 list-none space-y-0.5 ps-0 text-[11px] text-zinc-800">{doc.awards.map((a) => <li key={a.id}><span className="font-semibold text-zinc-900">{a.title}</span>{[a.issuer, a.date].filter(Boolean).length ? ` — ${[a.issuer, a.date].filter(Boolean).join(' · ')}` : ''}</li>)}</ul></section> : null}
      {doc.publications?.length ? <section className={spacing}><SectionHeading title="Publications" spec={spec} /><ul className="mt-1 list-none space-y-0.5 ps-0 text-[11px] text-zinc-800">{doc.publications.map((pub) => <li key={pub.id}><span className="font-semibold text-zinc-900">{pub.title}</span>{[pub.venue, pub.date].filter(Boolean).length ? ` — ${[pub.venue, pub.date].filter(Boolean).join(' · ')}` : ''}</li>)}</ul></section> : null}
      {doc.languages.length > 0 ? <section className={spacing}><SectionHeading title="Languages" spec={spec} /><p className="mt-1 text-[11px] text-zinc-800">{doc.languages.join(' · ')}</p></section> : null}
      {(doc.customSections ?? []).filter((s) => s.items.length > 0).map((sec) => (
        <section key={sec.id} className={spacing}><SectionHeading title={sec.title} spec={spec} />
          <ul className="mt-1 list-none space-y-0.5 ps-0 text-[11px] text-zinc-800">{sec.items.map((it) => <li key={it.id}>{it.heading ? <span className="font-semibold text-zinc-900">{it.heading}: </span> : null}{it.text}</li>)}</ul>
        </section>
      ))}
      {doc.refereesText ? <section className={spacing}><SectionHeading title="Referees" spec={spec} /><p className="mt-1 text-[10.5px] text-zinc-700">{doc.refereesText}</p></section> : null}
    </>
  );
}

export function PaperCvSheet(props: PaperCvSheetProps): ReactElement {
  const { baseCv, packet, archetype, theme, vault, job, highlightMatches = false, estimatedPages = 1, pageDensity } = props;
  const doc = useMemo(() => buildCanonicalCvDocument({ baseCv, packet, archetype: archetype.id, theme, ...(pageDensity ? { pageDensity } : {}), vault }), [archetype.id, baseCv, packet, pageDensity, theme, vault]);
  const ctrl = useSheetEditController(props, doc.summary);
  const spec = PAPER_THEME_STYLES[theme];
  const isCompact = spec.compact || pageDensity === '1_page_compact';
  const spacing = isCompact ? 'mt-1.5' : 'mt-2.5';
  const keywords = [...new Set([...packet.bulletDiffs.flatMap((d) => d.matchedKeywords), ...job.requiredSkills])];
  const fold = computePageFoldPlan(doc, ctrl.summaryText, ctrl.overrides, ctrl.hiddenIds, pageDensity);
  const foldBanner = fold.overflowLines > 0 ? (
    <div role="separator" aria-label="Page 1 to Page 2 fold" className="my-3 flex items-center gap-2 border-y border-dashed border-cobalt-border bg-cobalt-tint/50 px-2 py-1 text-[10px] font-medium text-cobalt">
      <span className="tabular-telemetry">Page 1 fold · +{fold.overflowLines} lines overflow to Page 2 (est. {Math.max(2, estimatedPages)} pages)</span>
    </div>
  ) : null;
  const ratioClass = doc.paperSize === 'letter' ? 'aspect-[8.5/11]' : 'aspect-[210/297]';
  return (
    <div className={`${ratioClass} mx-auto w-full max-w-[760px] rounded-sm bg-white shadow-modal paper-sheet-shadow`}>
      <article className={`min-h-full rounded-sm border border-zinc-200 bg-white ${isCompact ? 'p-4' : 'p-6'} text-xs leading-snug text-zinc-900 ${spec.fontClass}`} aria-label={`Live CV sheet — ${doc.policy.label}`}>
        <SheetHeader doc={doc} baseCv={baseCv} spec={spec} />
        {doc.skillsPosition === 'top' ? <SkillsBlock groups={doc.skillGroups} spec={spec} keywords={keywords} highlightMatches={highlightMatches} spacing={spacing} /> : null}
        {doc.policy.showSummary && ctrl.summaryText ? (
          <section className={spacing}>
            <SectionHeading title={doc.summaryHeading} spec={spec} />
            {ctrl.editingId === 'summary' ? <InlineTextarea label="Edit tailored summary" value={ctrl.draft} onChange={ctrl.setDraft} onCommit={() => { ctrl.setSummary(ctrl.draft.trim() || null); ctrl.setEditingId(null); }} onCancel={() => ctrl.setEditingId(null)} /> : <button type="button" onClick={() => { ctrl.setEditingId('summary'); ctrl.setDraft(ctrl.summaryText); }} className="mt-1 w-full cursor-text rounded-sm text-start text-[11px] leading-snug text-zinc-800 hover:bg-zinc-50">{ctrl.summaryText}</button>}
          </section>
        ) : null}
        <ExperienceList doc={doc} spec={spec} keywords={keywords} highlightMatches={highlightMatches} ctrl={ctrl} spacing={spacing} foldAfterIdx={fold.foldExpIdx} foldBanner={foldBanner} />
        {fold.foldAfterExpSection ? foldBanner : null}
        {doc.skillsPosition === 'bottom' ? <SkillsBlock groups={doc.skillGroups} spec={spec} keywords={keywords} highlightMatches={highlightMatches} spacing={spacing} /> : null}
        <EducationSection doc={doc} spec={spec} spacing={spacing} />
        <AdditionalSections doc={doc} spec={spec} spacing={spacing} />
      </article>
    </div>
  );
}
