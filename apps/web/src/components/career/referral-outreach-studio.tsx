'use client';

import type { AutopilotWorkspaceState } from '@ja/core/types';
import { getStageTone } from '@ja/ui';
import { Check, Copy, ExternalLink, Plus, Search, Users } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';
import { isConfirmedSelfReported } from '../../lib/autopilot/submission-state';

type OutreachStage = 'Drafted' | 'Sent' | 'Replied' | 'Referred';
type TargetOption = { key: string; company: string; roleTitle: string; badge: string; hasConfirmedSubmission: boolean };
type OutreachContact = { id: string; name: string; channel: string; stage: OutreachStage };
type TrackerMap = Record<string, OutreachContact[]>;
type OutreachTemplate = { id: string; audience: string; subject: string; body: string };

const STORAGE_KEY = 'ja_referrals_v5';
const STAGES: readonly OutreachStage[] = ['Drafted', 'Sent', 'Replied', 'Referred'];

function buildTargetOptions(state: AutopilotWorkspaceState): TargetOption[] {
  const confirmedKeys = new Set<string>();
  for (const app of state.applications) {
    if (isConfirmedSelfReported(app) && app.company) confirmedKeys.add(`${app.company}::${app.roleTitle}`);
  }
  const seen = new Set<string>();
  const options: TargetOption[] = [];
  const push = (company: string, roleTitle: string, badge: string): void => {
    const key = `${company}::${roleTitle}`;
    if (!company || seen.has(key)) return;
    seen.add(key);
    options.push({ key, company, roleTitle, badge, hasConfirmedSubmission: confirmedKeys.has(key) });
  };
  for (const app of state.applications) push(app.company, app.roleTitle, isConfirmedSelfReported(app) ? 'Submitted by you' : 'Packet prepared');
  for (const job of state.jobs) if (job.status !== 'skipped') push(job.company, job.title, 'Portal');
  if (options.length === 0) push('Target Company', state.baseCv.headline || 'Senior Engineer', 'Custom');
  return options;
}

function buildDiscoveryLinks(company: string, roleTitle: string): readonly { label: string; href: string }[] {
  const q = (query: string): string => `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  return [
    { label: 'Hiring Managers', href: q(`site:linkedin.com/in "${company}" ("Engineering Manager" OR "Hiring Manager" OR "Director")`) },
    { label: 'Technical Recruiters', href: q(`site:linkedin.com/in "${company}" ("Technical Recruiter" OR "Talent Partner")`) },
    { label: 'Team Peers & Alumni', href: q(`site:linkedin.com/in "${company}" "${roleTitle}"`) },
  ];
}

function buildTemplates(
  company: string,
  roleTitle: string,
  fullName: string,
  headline: string,
  bullet: string,
  isConfirmedSubmitted: boolean,
): readonly OutreachTemplate[] {
  const lead = `${bullet.charAt(0).toLowerCase()}${bullet.slice(1)}`;
  const hmOpening = isConfirmedSubmitted
    ? `I recently submitted my application for ${roleTitle} at ${company}.`
    : `I'm preparing to apply for the ${roleTitle} role at ${company}.`;
  const recOpening = isConfirmedSubmitted
    ? `Following up on my submitted ${roleTitle} application at ${company}.`
    : `I'm very interested in the ${roleTitle} role at ${company} and preparing my application.`;
  return [
    { id: 'hiring-manager', audience: 'Hiring Manager', subject: `${roleTitle} at ${company} — ${headline}`, body: `Hi [Name],\n\n${hmOpening} As a ${headline}, I recently ${lead}\n\nWould appreciate 10 minutes to discuss how this supports your roadmap.\n\nBest,\n${fullName}` },
    { id: 'team-peer', audience: 'Team Peer / Alumni', subject: `Quick question on ${company}'s ${roleTitle} team`, body: `Hi [Name],\n\nSaw your work at ${company} while researching ${roleTitle}. My background is ${headline}, where I recently ${lead}\n\nIf you have 5 minutes, I'd value your perspective on the team.\n\nThanks,\n${fullName}` },
    { id: 'technical-recruiter', audience: 'Technical Recruiter', subject: `Candidate note: ${roleTitle} (${fullName})`, body: `Hi [Name],\n\n${recOpening} I'm a ${headline} and recently ${lead}\n\nHappy to share my tailored CV or schedule an intro screen.\n\nBest,\n${fullName}` },
  ];
}

function stageBadgeClass(stage: OutreachStage): string {
  if (stage === 'Referred') return getStageTone('offer').className;
  if (stage === 'Replied') return getStageTone('interview').className;
  if (stage === 'Sent') return getStageTone('submitted').className;
  return getStageTone('drafted').className;
}

function readTrackerMap(): TrackerMap {
  if (typeof window === 'undefined') return {};
  try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as TrackerMap; } catch { return {}; }
}

function writeTrackerMap(map: TrackerMap): void {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch { /* quota */ }
}

function DiscoveryCard({ options, selected, onSelect }: { options: TargetOption[]; selected: TargetOption; onSelect: (key: string) => void }): ReactElement {
  const links = buildDiscoveryLinks(selected.company, selected.roleTitle);
  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="min-w-64 flex-1 text-xs font-medium text-ink-secondary">
          Active Company &amp; Role
          <select aria-label="Active Company and Role" value={selected.key} onChange={(e) => onSelect(e.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm font-medium text-ink">
            {options.map((opt) => <option key={opt.key} value={opt.key}>{opt.company} — {opt.roleTitle} ({opt.badge})</option>)}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center rounded border px-2.5 py-1 text-[11px] font-semibold ${selected.hasConfirmedSubmission ? 'border-emerald-border bg-emerald-tint text-emerald' : 'border-cobalt-border bg-cobalt-tint text-cobalt'}`}>
            {selected.hasConfirmedSubmission ? 'Post-submission follow-up' : 'Pre-application outreach'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded border border-emerald-border bg-emerald-tint px-2.5 py-1 text-[11px] font-semibold text-emerald">
            <Search className="size-3.5" aria-hidden="true" />
            Public Boolean Search · Zero Scraping
          </span>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {links.map((link) => (
          <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-cobalt-border hover:text-cobalt">
            <span>Find {link.label}</span>
            <ExternalLink className="size-3.5 shrink-0 text-ink-tertiary" aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  );
}

function TemplatesSection({ templates, copiedId, proofSource, onCopy }: { templates: readonly OutreachTemplate[]; copiedId: string | null; proofSource: string; onCopy: (t: OutreachTemplate) => void }): ReactElement {
  return (
    <section aria-label="Grounded outreach templates" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {templates.map((tpl) => {
        const copied = copiedId === tpl.id;
        return (
          <article key={tpl.id} className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">{tpl.audience}</h2>
                <span className="rounded border border-emerald-border bg-emerald-tint px-2 py-0.5 text-[11px] font-medium text-emerald">{proofSource}</span>
              </div>
              <p className="rounded-md border border-border bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-secondary">Subject: {tpl.subject}</p>
              <p className="whitespace-pre-line text-xs leading-relaxed text-ink-secondary">{tpl.body}</p>
            </div>
            <button type="button" onClick={() => onCopy(tpl)} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-cobalt-border hover:text-cobalt">
              {copied ? <Check className="size-3.5 text-emerald" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              <span>{copied ? 'Copied ✓' : '1-Click Copy'}</span>
            </button>
          </article>
        );
      })}
    </section>
  );
}

function TrackerContactRow({ contact, onStageChange }: { contact: OutreachContact; onStageChange: (id: string, stage: OutreachStage) => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5">
      <div>
        <p className="text-sm font-medium text-ink">{contact.name}</p>
        <p className="text-xs text-ink-secondary">{contact.channel}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Stage for ${contact.name}`}>
        {STAGES.map((stage) => (
          <button key={stage} type="button" onClick={() => onStageChange(contact.id, stage)} aria-pressed={contact.stage === stage} className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-opacity ${contact.stage === stage ? stageBadgeClass(stage) : 'border-border bg-canvas text-ink-tertiary opacity-70 hover:opacity-100'}`}>
            {stage}
          </button>
        ))}
      </div>
    </div>
  );
}

function TrackerSection({ company, contacts, onAdd, onStageChange }: { company: string; contacts: OutreachContact[]; onAdd: (name: string, channel: string) => void; onStageChange: (id: string, stage: OutreachStage) => void }): ReactElement {
  const [name, setName] = useState('');
  const [channel, setChannel] = useState('');
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim(), channel.trim() || 'LinkedIn DM');
    setName('');
    setChannel('');
  };
  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-cobalt" aria-hidden="true" />
          <h2 className="font-serif text-lg font-medium text-ink">Outreach Tracker — {company}</h2>
        </div>
        <span className="tabular-telemetry text-xs text-ink-tertiary">{contacts.length} contacts</span>
      </div>
      <form onSubmit={submit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contact name (e.g. Priya Nair)" aria-label="Contact name" className="rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink" />
        <input value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="Role / Channel (e.g. Eng Mgr · Email)" aria-label="Role or channel" className="rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink" />
        <button type="submit" className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt transition-colors hover:bg-cobalt-hover">
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add contact</span>
        </button>
      </form>
      <div className="space-y-2">
        {contacts.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-surface-subtle px-3 py-4 text-center text-xs text-ink-tertiary">
            No contacts logged for {company} yet. Add an insider or recruiter above to track warm outreach.
          </p>
        ) : contacts.map((c) => <TrackerContactRow key={c.id} contact={c} onStageChange={onStageChange} />)}
      </div>
    </section>
  );
}

export function ReferralOutreachStudio(): ReactElement {
  const { state } = useAutopilot();
  const options = useMemo(() => buildTargetOptions(state), [state]);
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [trackerMap, setTrackerMap] = useState<TrackerMap>({});

  useEffect(() => { setTrackerMap(readTrackerMap()); }, []);

  const selected = options.find((opt) => opt.key === selectedKey) ?? options[0]!;
  const topExp = state.baseCv.experiences[0];
  const bullet = topExp?.bullets[0] ?? state.baseCv.summary;
  const templates = useMemo(
    () => buildTemplates(selected.company, selected.roleTitle, state.baseCv.fullName, state.baseCv.headline, bullet, selected.hasConfirmedSubmission),
    [selected.company, selected.roleTitle, selected.hasConfirmedSubmission, state.baseCv.fullName, state.baseCv.headline, bullet],
  );
  const handleCopy = (tpl: OutreachTemplate): void => {
    void navigator.clipboard?.writeText(`Subject: ${tpl.subject}\n\n${tpl.body}`);
    setCopiedId(tpl.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === tpl.id ? null : prev)), 1800);
  };
  const commitContacts = (updater: (list: OutreachContact[]) => OutreachContact[]): void => {
    setTrackerMap((prev) => {
      const next = { ...prev, [selected.company]: updater(prev[selected.company] ?? []) };
      writeTrackerMap(next);
      return next;
    });
  };
  return (
    <div className="space-y-6">
      <DiscoveryCard options={options} selected={selected} onSelect={setSelectedKey} />
      <TemplatesSection templates={templates} copiedId={copiedId} proofSource={topExp ? `Grounded · ${topExp.company}` : 'Grounded · Base CV'} onCopy={handleCopy} />
      <TrackerSection company={selected.company} contacts={trackerMap[selected.company] ?? []} onAdd={(name, channel) => commitContacts((list) => [...list, { id: `ref-${Date.now().toString(36)}`, name, channel, stage: 'Drafted' }])} onStageChange={(id, stage) => commitContacts((list) => list.map((c) => (c.id === id ? { ...c, stage } : c)))} />
    </div>
  );
}
