'use client';

import type { BaseCvExperience, BaseCvProfile } from '@ja/core/types';
import { CheckCircle2, Plus, X } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';

function SkillAddForm({ onAdd }: { onAdd: (skill: string) => void }): ReactElement {
  const [draft, setDraft] = useState('');
  function handleAdd(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const cleaned = draft.trim();
    if (cleaned) onAdd(cleaned);
    setDraft('');
  }
  return (
    <form onSubmit={handleAdd} className="flex gap-2">
      <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add verified skill..." aria-label="Add verified skill" className="flex-1 rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink" />
      <button type="submit" className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink hover:border-border-strong">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /><span>Add</span>
      </button>
    </form>
  );
}

function SkillsEditor({ skills, onChange }: { skills: readonly string[]; onChange: (next: string[]) => void }): ReactElement {
  function handleAddSkill(skill: string): void {
    if (!skills.some((s) => s.toLowerCase() === skill.toLowerCase())) onChange([...skills, skill]);
  }
  return (
    <div className="space-y-2.5">
      <span className="text-xs font-medium text-ink-secondary">Verified Skills ({skills.length})</span>
      <div className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <span key={skill} className="inline-flex items-center gap-1 rounded-md border border-border bg-canvas px-2 py-0.5 text-xs text-ink">
            <span>{skill}</span>
            <button type="button" aria-label={`Remove skill ${skill}`} onClick={() => onChange(skills.filter((s) => s !== skill))} className="text-ink-tertiary hover:text-crimson">
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>
      <SkillAddForm onAdd={handleAddSkill} />
    </div>
  );
}

function BulletAddForm({ onAdd }: { onAdd: (bullet: string) => void }): ReactElement {
  const [newBullet, setNewBullet] = useState('');
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const cleaned = newBullet.trim();
    if (cleaned) onAdd(cleaned);
    setNewBullet('');
  }
  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input type="text" value={newBullet} onChange={(e) => setNewBullet(e.target.value)} placeholder="Add quantified achievement bullet..." aria-label="Add quantified achievement bullet" className="flex-1 rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs text-ink" />
      <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-cobalt-btn px-3 py-1.5 text-xs font-medium text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /><span>Add Bullet</span>
      </button>
    </form>
  );
}

function ExperienceBulletsEditor({
  experiences,
  onChange,
}: {
  experiences: readonly BaseCvExperience[];
  onChange: (next: BaseCvExperience[]) => void;
}): ReactElement {
  const [selectedExpId, setSelectedExpId] = useState(experiences[0]?.id ?? '');
  const activeExp = experiences.find((exp) => exp.id === selectedExpId) ?? experiences[0];
  if (!activeExp) return <p className="text-xs text-ink-tertiary">No experience entries loaded.</p>;

  const updateBullet = (index: number, value: string): void => {
    onChange(experiences.map((e) => (e.id === activeExp.id ? { ...e, bullets: e.bullets.map((b, i) => (i === index ? value : b)) } : e)));
  };
  const addBullet = (bullet: string): void => {
    onChange(experiences.map((e) => (e.id === activeExp.id ? { ...e, bullets: [...e.bullets, bullet] } : e)));
  };

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-secondary">Base CV Experience Bullets</span>
        <select aria-label="Select experience role" value={activeExp.id} onChange={(e) => setSelectedExpId(e.target.value)} className="rounded-lg border border-border bg-canvas px-2.5 py-1 text-xs text-ink">
          {experiences.map((exp) => (<option key={exp.id} value={exp.id}>{exp.company} — {exp.roleTitle}</option>))}
        </select>
      </div>
      <div className="space-y-2">
        {activeExp.bullets.map((bullet, idx) => (
          <textarea key={`${activeExp.id}-${idx}`} rows={2} aria-label={`${activeExp.company} bullet ${idx + 1}`} value={bullet} onChange={(e) => updateBullet(idx, e.target.value)} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs leading-relaxed text-ink" />
        ))}
      </div>
      <BulletAddForm onAdd={addBullet} />
    </div>
  );
}

export function BaseCvEditor({
  baseCv,
  onUpdate,
}: {
  baseCv: BaseCvProfile;
  onUpdate: (patch: Partial<BaseCvProfile>) => void;
}): ReactElement {
  return (
    <section aria-label="Master Base CV Editor" className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-sans text-base font-semibold text-ink">Master Base CV</h2>
          <p className="text-xs text-ink-tertiary">{baseCv.sourceFileName}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-medium text-emerald">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /><span>Synced to Loops</span>
        </span>
      </div>
      <label className="block space-y-1 text-xs font-medium text-ink-secondary">
        <span>Base CV Headline</span>
        <input type="text" value={baseCv.headline} onChange={(e) => onUpdate({ headline: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink" />
      </label>
      <label className="block space-y-1 text-xs font-medium text-ink-secondary">
        <span>Executive Summary</span>
        <textarea rows={3} value={baseCv.summary} onChange={(e) => onUpdate({ summary: e.target.value })} className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs leading-relaxed text-ink" />
      </label>
      <SkillsEditor skills={baseCv.skills} onChange={(skills) => onUpdate({ skills })} />
      <ExperienceBulletsEditor experiences={baseCv.experiences} onChange={(experiences) => onUpdate({ experiences })} />
    </section>
  );
}
