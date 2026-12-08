'use client';

import type {
  CvAwardV2, CvCertificationV2, CvContactLink, CvContactLinkKind, CvCustomSectionItemV2,
  CvCustomSectionV2, CvEducationV2, CvExperienceV2, CvLanguageV2, CvProfileV2, CvProjectV2,
  CvPublicationV2, CvSkillCategory,
} from '@ja/core/types';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

type EditorTab = 'identity' | 'skills' | 'experience' | 'education' | 'credentials' | 'portfolio' | 'custom';
type FieldDef<T> = { key: keyof T & string; label: string; placeholder?: string; span2?: boolean };

const INPUT_CLS = 'w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt';
const ADD_BTN_CLS = 'inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt';
const ICON_BTN_CLS = 'rounded p-1 text-ink-tertiary hover:bg-surface-subtle hover:text-ink disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt';
const LINK_KINDS: CvContactLinkKind[] = ['linkedin', 'github', 'portfolio', 'scholar', 'x', 'other'];

const uid = (prefix: string): string => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const moveRow = <T,>(items: readonly T[], idx: number, delta: -1 | 1): T[] => {
  const next = idx + delta;
  if (next < 0 || next >= items.length) return [...items];
  const copy = [...items];
  const [moved] = copy.splice(idx, 1);
  if (moved !== undefined) copy.splice(next, 0, moved);
  return copy;
};
const removeRow = <T,>(items: readonly T[], idx: number): T[] => items.filter((_, i) => i !== idx);
const patchRow = <T,>(items: readonly T[], idx: number, patch: Partial<T>): T[] => items.map((item, i) => (i === idx ? { ...item, ...patch } : item));

function RowActions({ label, idx, len, onMove, onRemove }: {
  label: string; idx: number; len: number; onMove: (d: -1 | 1) => void; onRemove: () => void;
}): ReactElement {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button type="button" aria-label={`Move ${label} up`} disabled={idx === 0} onClick={() => onMove(-1)} className={ICON_BTN_CLS}><ArrowUp className="size-3.5" aria-hidden="true" /></button>
      <button type="button" aria-label={`Move ${label} down`} disabled={idx >= len - 1} onClick={() => onMove(1)} className={ICON_BTN_CLS}><ArrowDown className="size-3.5" aria-hidden="true" /></button>
      <button type="button" aria-label={`Delete ${label}`} onClick={onRemove} className={`${ICON_BTN_CLS} hover:text-crimson`}><Trash2 className="size-3.5" aria-hidden="true" /></button>
    </div>
  );
}

function TextInput({ label, value, placeholder, onChange, multiline }: {
  label: string; value: string; placeholder?: string | undefined; onChange: (v: string) => void; multiline?: boolean | undefined;
}): ReactElement {
  return (
    <label className="block space-y-1 text-[11px] font-medium text-ink-secondary">
      <span>{label}</span>
      {multiline
        ? <textarea rows={2} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={INPUT_CLS} />
        : <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={INPUT_CLS} />}
    </label>
  );
}

function StringListEditor({ label, itemLabel, items, placeholder, onChange }: {
  label: string; itemLabel: string; items: readonly string[]; placeholder: string; onChange: (next: string[]) => void;
}): ReactElement {
  const [draft, setDraft] = useState('');
  const add = (): void => { const clean = draft.trim(); if (!clean) return; onChange([...items, clean]); setDraft(''); };
  return (
    <div className="space-y-1.5 border-t border-border pt-2">
      <span className="block text-[11px] font-medium text-ink-secondary">{label} ({items.length})</span>
      {items.map((item, idx) => (
        <div key={`${itemLabel}-${idx}`} className="flex items-start gap-1">
          <textarea rows={2} aria-label={`${itemLabel} ${idx + 1}`} value={item} onChange={(e) => onChange(items.map((v, i) => (i === idx ? e.target.value : v)))} className={`${INPUT_CLS} flex-1`} />
          <RowActions label={`${itemLabel} ${idx + 1}`} idx={idx} len={items.length} onMove={(d) => onChange(moveRow(items, idx, d))} onRemove={() => onChange(removeRow(items, idx))} />
        </div>
      ))}
      <div className="flex gap-1.5">
        <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} placeholder={placeholder} aria-label={`New ${itemLabel}`} className={`${INPUT_CLS} flex-1`} />
        <button type="button" onClick={add} className={ADD_BTN_CLS}><Plus className="size-3.5" aria-hidden="true" />Add</button>
      </div>
    </div>
  );
}

function ContactLinksList({ links, onChange }: { links: readonly CvContactLink[]; onChange: (next: CvContactLink[]) => void }): ReactElement {
  const addLink = (): void => onChange([...links, { id: uid('link'), label: 'Link', kind: 'other', url: '' }]);
  return (
    <div className="space-y-2 border-t border-border pt-3">
      <div className="flex items-center justify-between"><span className="text-xs font-semibold text-ink">Contact Links ({links.length})</span><button type="button" onClick={addLink} className={ADD_BTN_CLS}><Plus className="size-3.5" aria-hidden="true" />Add Link</button></div>
      {links.map((link, idx) => (
        <div key={link.id} className="grid grid-cols-1 gap-1.5 rounded-lg border border-border bg-surface p-2 sm:grid-cols-[110px_1fr_2fr_auto]">
          <select aria-label={`Link ${idx + 1} type`} value={link.kind} onChange={(e) => onChange(patchRow(links, idx, { kind: e.target.value as CvContactLinkKind }))} className={INPUT_CLS}>
            {LINK_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <input type="text" aria-label={`Link ${idx + 1} label`} value={link.label} placeholder="Label" onChange={(e) => onChange(patchRow(links, idx, { label: e.target.value }))} className={INPUT_CLS} />
          <input type="text" aria-label={`Link ${idx + 1} URL`} value={link.url} placeholder="https://..." onChange={(e) => onChange(patchRow(links, idx, { url: e.target.value }))} className={INPUT_CLS} />
          <RowActions label={`link ${idx + 1}`} idx={idx} len={links.length} onMove={(d) => onChange(moveRow(links, idx, d))} onRemove={() => onChange(removeRow(links, idx))} />
        </div>
      ))}
    </div>
  );
}

function IdentityContactSection({ v2, onChange }: { v2: CvProfileV2; onChange: (next: CvProfileV2) => void }): ReactElement {
  const { identity, contact } = v2;
  const setId = (patch: Partial<CvProfileV2['identity']>): void => onChange({ ...v2, identity: { ...identity, ...patch } });
  const setContact = (patch: Partial<CvProfileV2['contact']>): void => onChange({ ...v2, contact: { ...contact, ...patch } });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <TextInput label="Full Name" value={identity.fullName} onChange={(fullName) => setId({ fullName })} />
        <TextInput label="Headline" value={identity.headline} onChange={(headline) => setId({ headline })} />
        <TextInput label="Location" value={identity.location.raw} placeholder="Singapore / London, UK" onChange={(raw) => setId({ location: { ...identity.location, raw } })} />
        <TextInput label="Work Authorization" value={identity.workAuthorization} placeholder="Employment Pass / Citizen" onChange={(workAuthorization) => setId({ workAuthorization })} />
        <TextInput label="Email" value={contact.email} placeholder="you@example.com" onChange={(email) => setContact({ email })} />
        <TextInput label="Phone" value={contact.phone} placeholder="+1 (555) 010-2030" onChange={(phone) => setContact({ phone })} />
      </div>
      <ContactLinksList links={contact.links} onChange={(links) => setContact({ links })} />
    </div>
  );
}

function SummarySkillsSection({ v2, onChange }: { v2: CvProfileV2; onChange: (next: CvProfileV2) => void }): ReactElement {
  const cats = v2.skillCategories;
  const setCats = (skillCategories: CvSkillCategory[]): void => onChange({ ...v2, skillCategories });
  return (
    <div className="space-y-3">
      <TextInput label="Executive Summary" value={v2.summary} multiline onChange={(summary) => onChange({ ...v2, summary })} />
      <div className="space-y-2 border-t border-border pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-ink">Skill Categories ({cats.length})</span>
          <button type="button" onClick={() => setCats([...cats, { id: uid('cat'), category: 'Skills', items: [] }])} className={ADD_BTN_CLS}><Plus className="size-3.5" aria-hidden="true" />Add Category</button>
        </div>
        {cats.map((cat, idx) => (
          <div key={cat.id} className="space-y-2 rounded-lg border border-border bg-surface p-2.5">
            <div className="flex items-center gap-2">
              <input type="text" aria-label={`Skill category ${idx + 1} name`} value={cat.category} onChange={(e) => setCats(patchRow(cats, idx, { category: e.target.value }))} className={`${INPUT_CLS} flex-1 font-medium`} />
              <RowActions label={`skill category ${cat.category}`} idx={idx} len={cats.length} onMove={(d) => setCats(moveRow(cats, idx, d))} onRemove={() => setCats(removeRow(cats, idx))} />
            </div>
            <StringListEditor label="Skills" itemLabel={`${cat.category} skill`} items={cat.items} placeholder="Add skill (e.g. PostgreSQL)..." onChange={(items) => setCats(patchRow(cats, idx, { items }))} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ExperienceSection({ experiences, onChange }: { experiences: readonly CvExperienceV2[]; onChange: (next: CvExperienceV2[]) => void }): ReactElement {
  const addRole = (): void => onChange([{ id: uid('exp'), roleTitle: 'Role Title', company: 'Company', startDate: '', endDate: '', isCurrent: false, periodRaw: '2024 — Present', location: '', employmentType: '', companySummary: '', highlights: [] }, ...experiences]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><span className="text-xs font-semibold text-ink">Experience Roles ({experiences.length})</span><button type="button" onClick={addRole} className={ADD_BTN_CLS}><Plus className="size-3.5" aria-hidden="true" />Add Role</button></div>
      {experiences.map((exp, idx) => (
        <article key={exp.id} className="space-y-2 rounded-lg border border-border bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">{exp.company || 'Untitled'} — {exp.roleTitle || 'Role'}</span>
            <RowActions label={`role ${exp.company || idx + 1}`} idx={idx} len={experiences.length} onMove={(d) => onChange(moveRow(experiences, idx, d))} onRemove={() => onChange(removeRow(experiences, idx))} />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <TextInput label="Company" value={exp.company} onChange={(company) => onChange(patchRow(experiences, idx, { company }))} />
            <TextInput label="Role Title" value={exp.roleTitle} onChange={(roleTitle) => onChange(patchRow(experiences, idx, { roleTitle }))} />
            <TextInput label="Period Label" value={exp.periodRaw} placeholder="2020-08 — Present" onChange={(periodRaw) => onChange(patchRow(experiences, idx, { periodRaw }))} />
            <TextInput label="Location" value={exp.location} placeholder="Singapore" onChange={(location) => onChange(patchRow(experiences, idx, { location }))} />
          </div>
          <StringListEditor label="Experience Bullets" itemLabel={`${exp.company || 'Role'} bullet`} items={exp.highlights.map((h) => h.text)} placeholder="Add quantified bullet..." onChange={(texts) => onChange(patchRow(experiences, idx, { highlights: texts.map((text, hi) => ({ ...(exp.highlights[hi] ?? { id: uid('h') }), text })) }))} />
        </article>
      ))}
    </div>
  );
}

function DescriptorListSection<T extends { id: string; highlights?: string[] }>({
  title, noun, items, fields, hasHighlights, makeEmpty, titleOf, onChange,
}: {
  title: string; noun: string; items: readonly T[]; fields: readonly FieldDef<T>[]; hasHighlights?: boolean | undefined;
  makeEmpty: () => T; titleOf: (item: T) => string; onChange: (next: T[]) => void;
}): ReactElement {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between"><span className="text-xs font-semibold text-ink">{title} ({items.length})</span><button type="button" onClick={() => onChange([...items, makeEmpty()])} className={ADD_BTN_CLS}><Plus className="size-3.5" aria-hidden="true" />Add {noun}</button></div>
      {items.map((item, idx) => (
        <div key={item.id} className="space-y-2 rounded-lg border border-border bg-surface p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-ink">{titleOf(item) || `${noun} ${idx + 1}`}</span>
            <RowActions label={`${noun} ${idx + 1}`} idx={idx} len={items.length} onMove={(d) => onChange(moveRow(items, idx, d))} onRemove={() => onChange(removeRow(items, idx))} />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key} className={f.span2 ? 'sm:col-span-2' : undefined}>
                <TextInput label={f.label} value={String(item[f.key] ?? '')} placeholder={f.placeholder} onChange={(val) => onChange(patchRow(items, idx, { [f.key]: val } as Partial<T>))} />
              </div>
            ))}
          </div>
          {hasHighlights ? <StringListEditor label="Highlights" itemLabel={`${noun} highlight`} items={item.highlights ?? []} placeholder="Add highlight..." onChange={(highlights) => onChange(patchRow(items, idx, { highlights } as Partial<T>))} /> : null}
        </div>
      ))}
    </div>
  );
}

function CustomSectionsPanel({ sections, onChange }: { sections: readonly CvCustomSectionV2[]; onChange: (next: CvCustomSectionV2[]) => void }): ReactElement {
  const addSection = (): void => onChange([...sections, { id: uid('sec'), title: 'Additional Information', items: [] }]);
  const addItem = (si: number): void => onChange(patchRow(sections, si, { items: [...sections[si]!.items, { id: uid('ci'), heading: '', text: '' }] }));
  const setItem = (si: number, ii: number, patch: Partial<CvCustomSectionItemV2>): void => onChange(patchRow(sections, si, { items: patchRow(sections[si]!.items, ii, patch) }));
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><span className="text-xs font-semibold text-ink">Custom Sections ({sections.length})</span><button type="button" onClick={addSection} className={ADD_BTN_CLS}><Plus className="size-3.5" aria-hidden="true" />Add Section</button></div>
      {sections.map((sec, si) => (
        <div key={sec.id} className="space-y-2 rounded-lg border border-border bg-surface p-2.5">
          <div className="flex items-center gap-2">
            <input type="text" aria-label={`Custom section ${si + 1} title`} value={sec.title} onChange={(e) => onChange(patchRow(sections, si, { title: e.target.value }))} className={`${INPUT_CLS} flex-1 font-semibold`} />
            <button type="button" onClick={() => addItem(si)} className={ADD_BTN_CLS}><Plus className="size-3.5" aria-hidden="true" />Item</button>
            <RowActions label={`section ${sec.title}`} idx={si} len={sections.length} onMove={(d) => onChange(moveRow(sections, si, d))} onRemove={() => onChange(removeRow(sections, si))} />
          </div>
          {sec.items.map((item, ii) => (
            <div key={item.id} className="grid grid-cols-1 gap-1.5 rounded border border-border bg-canvas p-2 sm:grid-cols-[1fr_2fr_auto]">
              <input type="text" aria-label={`Item ${ii + 1} heading`} value={item.heading ?? ''} placeholder="Label / Heading" onChange={(e) => setItem(si, ii, { heading: e.target.value })} className={INPUT_CLS} />
              <input type="text" aria-label={`Item ${ii + 1} text`} value={item.text} placeholder="Details..." onChange={(e) => setItem(si, ii, { text: e.target.value })} className={INPUT_CLS} />
              <RowActions label={`item ${ii + 1}`} idx={ii} len={sec.items.length} onMove={(d) => onChange(patchRow(sections, si, { items: moveRow(sec.items, ii, d) }))} onRemove={() => onChange(patchRow(sections, si, { items: removeRow(sec.items, ii) }))} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

const EDU_FIELDS: FieldDef<CvEducationV2>[] = [{ key: 'institution', label: 'Institution' }, { key: 'degree', label: 'Degree' }, { key: 'fieldOfStudy', label: 'Field of Study' }, { key: 'location', label: 'Location' }, { key: 'startDate', label: 'Start Date' }, { key: 'endDate', label: 'End Date' }, { key: 'gpa', label: 'GPA / Honors' }];
const CERT_FIELDS: FieldDef<CvCertificationV2>[] = [{ key: 'name', label: 'Certification', span2: true }, { key: 'issuer', label: 'Issuer' }, { key: 'date', label: 'Date' }, { key: 'credentialId', label: 'Credential ID' }, { key: 'url', label: 'URL' }];
const LANG_FIELDS: FieldDef<CvLanguageV2>[] = [{ key: 'name', label: 'Language' }, { key: 'proficiency', label: 'Proficiency (CEFR / Native)' }];
const PROJ_FIELDS: FieldDef<CvProjectV2>[] = [{ key: 'name', label: 'Project Name' }, { key: 'role', label: 'Role' }, { key: 'date', label: 'Date' }, { key: 'url', label: 'URL' }];
const AWARD_FIELDS: FieldDef<CvAwardV2>[] = [{ key: 'title', label: 'Award Title', span2: true }, { key: 'issuer', label: 'Issuer' }, { key: 'date', label: 'Date' }, { key: 'summary', label: 'Summary', span2: true }];
const PUB_FIELDS: FieldDef<CvPublicationV2>[] = [{ key: 'title', label: 'Title', span2: true }, { key: 'venue', label: 'Venue' }, { key: 'date', label: 'Date' }, { key: 'authors', label: 'Authors' }, { key: 'url', label: 'URL' }];

function renderActiveSection(tab: EditorTab, v2: CvProfileV2, onChange: (n: CvProfileV2) => void): ReactElement {
  if (tab === 'identity') return <IdentityContactSection v2={v2} onChange={onChange} />;
  if (tab === 'skills') return <SummarySkillsSection v2={v2} onChange={onChange} />;
  if (tab === 'experience') return <ExperienceSection experiences={v2.experiences} onChange={(experiences) => onChange({ ...v2, experiences })} />;
  if (tab === 'education') return <DescriptorListSection title="Education" noun="Education" items={v2.education} fields={EDU_FIELDS} hasHighlights makeEmpty={() => ({ id: uid('edu'), institution: '', degree: '', fieldOfStudy: '', location: '', startDate: '', endDate: '', highlights: [] })} titleOf={(e) => e.institution || e.degree} onChange={(education) => onChange({ ...v2, education })} />;
  if (tab === 'credentials') return (
    <div className="space-y-4">
      <DescriptorListSection title="Certifications" noun="Certification" items={v2.certifications} fields={CERT_FIELDS} makeEmpty={() => ({ id: uid('cert'), name: '' })} titleOf={(c) => c.name} onChange={(certifications) => onChange({ ...v2, certifications })} />
      <DescriptorListSection title="Languages" noun="Language" items={v2.languages} fields={LANG_FIELDS} makeEmpty={() => ({ id: uid('lang'), name: '', proficiency: '' })} titleOf={(l) => l.name} onChange={(languages) => onChange({ ...v2, languages })} />
    </div>
  );
  if (tab === 'portfolio') return (
    <div className="space-y-4">
      <DescriptorListSection title="Projects" noun="Project" items={v2.projects} fields={PROJ_FIELDS} hasHighlights makeEmpty={() => ({ id: uid('proj'), name: '', highlights: [] })} titleOf={(p) => p.name} onChange={(projects) => onChange({ ...v2, projects })} />
      <DescriptorListSection title="Awards" noun="Award" items={v2.awards} fields={AWARD_FIELDS} makeEmpty={() => ({ id: uid('aw'), title: '' })} titleOf={(a) => a.title} onChange={(awards) => onChange({ ...v2, awards })} />
      <DescriptorListSection title="Publications" noun="Publication" items={v2.publications} fields={PUB_FIELDS} makeEmpty={() => ({ id: uid('pub'), title: '' })} titleOf={(p) => p.title} onChange={(publications) => onChange({ ...v2, publications })} />
    </div>
  );
  return <CustomSectionsPanel sections={v2.customSections} onChange={(customSections) => onChange({ ...v2, customSections })} />;
}

export function CvV2SectionEditor({ v2, onChange, headerAction }: {
  v2: CvProfileV2; onChange: (next: CvProfileV2) => void; headerAction?: ReactNode;
}): ReactElement {
  const [tab, setTab] = useState<EditorTab>('identity');
  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: 'identity', label: 'Identity & Contact' },
    { id: 'skills', label: `Summary & Skills (${v2.skillCategories.length})` },
    { id: 'experience', label: `Experience (${v2.experiences.length})` },
    { id: 'education', label: `Education (${v2.education.length})` },
    { id: 'credentials', label: `Certs & Langs (${v2.certifications.length + v2.languages.length})` },
    { id: 'portfolio', label: `Projects & Awards (${v2.projects.length + v2.awards.length + v2.publications.length})` },
    { id: 'custom', label: `Custom (${v2.customSections.length})` },
  ];
  return (
    <div className="space-y-3" aria-label="Canonical CV V2 section editor">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="CV sections" className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface-subtle p-1">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt ${tab === t.id ? 'bg-cobalt-btn text-ink-on-cobalt' : 'text-ink-secondary hover:text-ink'}`}>
              {t.label}
            </button>
          ))}
        </div>
        {headerAction}
      </div>
      {renderActiveSection(tab, v2, onChange)}
    </div>
  );
}
