'use client';

import { buildInterviewPrepDossier, type DomainPrepQuestion, type InterviewPrepDossier, type StarPromptCard } from '@ja/core/tailoring';
import type { AppliedApplication, BaseCvProfile } from '@ja/core/types';
import { AlertTriangle, ArrowLeft, ArrowUpRight, CheckCircle2, Clock, Download, Pause, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

type CardRating = 'confident' | 'polish';
type RatingMap = Record<string, CardRating>;
const PREP_SECONDS = 120;

function formatClock(totalSeconds: number): string {
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function buildFallbackApp(baseCv: BaseCvProfile): AppliedApplication {
  return {
    id: 'sample-prep', jobId: 'sample-job', loopId: 'sample-loop', loopName: baseCv.headline,
    company: 'Target Engineering Team', roleTitle: baseCv.headline, location: baseCv.location,
    salaryLabel: 'Market band', atsProvider: 'Greenhouse', matchScore: 88, stage: 'interview',
    appliedVia: 'autopilot_24_7', appliedAtLabel: 'Local workspace', latestNote: 'Prepared from your verified Base CV.',
    restitchedPacket: { tailoredHeadline: baseCv.headline, tailoredSummary: baseCv.summary, reorderedSkills: baseCv.skills, bulletDiffs: [], screeningQa: [], atsCompatibilityScore: 88 },
    interviewPrepPoints: [],
  };
}

function readRatings(appId: string): RatingMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(`ja_prep_ratings_${appId}`);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === 'object' ? (parsed as RatingMap) : {};
  } catch { return {}; }
}

function formatPrepMarkdown(dossier: InterviewPrepDossier): string {
  const stars = dossier.behavioralCards.map((c, i) => [
    `### ${i + 1}. ${c.question}`,
    `- **Grounded Fact:** \`${c.groundedFactLabel}\``,
    `- **Verified Bullet:** ${c.verifiedBullet}`,
    ...c.talkingPoints.map((p) => `- ${p}`),
  ].join('\n')).join('\n\n');
  const domain = dossier.domainQuestions.map((q) => `- **[${q.focusSkill}${q.gapWarning ? ' · GAP BRIDGE' : ''}]** ${q.question}`).join('\n');
  const ask = dossier.questionsToAsk.map((q, i) => `${i + 1}. ${q}`).join('\n');
  return `# Interview Prep — ${dossier.company} (${dossier.roleTitle})\n\n## Behavioral STAR Stories\n\n${stars}\n\n## Domain & Technical Deep-Dive\n\n${domain}\n\n## Questions to Ask Hiring Manager\n\n${ask}\n`;
}

function downloadMarkdown(dossier: InterviewPrepDossier): void {
  const slug = dossier.company.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'interview';
  const url = URL.createObjectURL(new Blob([formatPrepMarkdown(dossier)], { type: 'text/markdown;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slug}-interview-prep.md`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function PracticeTimer(): ReactElement {
  const [seconds, setSeconds] = useState(PREP_SECONDS);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || seconds <= 0) return;
    const id = window.setInterval(() => setSeconds((prev) => (prev <= 1 ? 0 : prev - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running, seconds]);

  useEffect(() => { if (seconds === 0 && running) setRunning(false); }, [seconds, running]);

  return (
    <section aria-label="2-Minute STAR Practice Timer" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-canvas text-cobalt"><Clock className="size-4" aria-hidden="true" /></div>
        <div>
          <p className="text-xs font-medium text-ink-tertiary">2-Minute STAR Practice Timer</p>
          <p className="mt-0.5 text-2xl font-semibold text-ink"><bdi dir="ltr" className="tabular-nums font-mono">{formatClock(seconds)}</bdi></p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setRunning((r) => !r)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cobalt-btn px-3.5 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">
          {running ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}<span>{running ? 'Pause' : 'Start'}</span>
        </button>
        <button type="button" onClick={() => { setRunning(false); setSeconds(PREP_SECONDS); }} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-ink hover:bg-surface-subtle">
          <RotateCcw className="size-3.5" aria-hidden="true" /><span>Reset</span>
        </button>
      </div>
    </section>
  );
}

function StudioHeader(props: { dossier: InterviewPrepDossier; app: AppliedApplication; isFallback: boolean }): ReactElement {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link href="/applications" className="inline-flex items-center gap-1 font-medium text-cobalt hover:underline">
            <ArrowLeft className="size-3.5 icon-directional" aria-hidden="true" /><span>Applications</span>
          </Link>
          <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 font-semibold text-emerald">Fact-Locked STAR Studio</span>
          {props.isFallback ? <span className="text-ink-tertiary">Showing workspace sample for {props.app.company}</span> : null}
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">{props.dossier.company} — {props.dossier.roleTitle}</h1>
        <p className="text-sm text-ink-secondary">{props.app.location} · {props.app.salaryLabel} · Grounded in verified Base CV facts only.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => downloadMarkdown(props.dossier)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-cobalt-btn px-4 py-2 text-xs font-semibold text-ink-on-cobalt hover:bg-cobalt-hover">
          <Download className="size-3.5" aria-hidden="true" /><span>Download Prep Sheet (.md)</span>
        </button>
        <Link href="/offers" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3.5 py-2 text-xs font-medium text-ink hover:border-border-strong">
          <span>Compensation Anchor</span><ArrowUpRight className="size-3.5 icon-directional text-ink-tertiary" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}

function StarCard({ card, rating, onRate }: { card: StarPromptCard; rating: CardRating | undefined; onRate: (next: CardRating) => void }): ReactElement {
  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-semibold text-emerald">
          <ShieldCheck className="size-3.5" aria-hidden="true" /><span>{card.groundedFactLabel}</span>
        </span>
        <h3 className="font-serif text-lg font-medium leading-snug text-ink">{card.question}</h3>
        <div className="rounded-lg border border-border bg-canvas p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">Verified Base CV Fact</p>
          <p className="mt-1 text-sm text-ink">{card.verifiedBullet}</p>
        </div>
        <ul className="space-y-1.5 text-xs leading-relaxed text-ink-secondary">
          {card.talkingPoints.map((pt) => <li key={pt} className="flex items-start gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-cobalt" aria-hidden="true" /><span>{pt}</span></li>)}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-ink-secondary">
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-ink">
          <input type="checkbox" checked={rating === 'confident'} onChange={() => onRate('confident')} className="size-4 accent-emerald" /><span>Confident</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-ink">
          <input type="checkbox" checked={rating === 'polish'} onChange={() => onRate('polish')} className="size-4 accent-amber" /><span>Needs Polish</span>
        </label>
      </div>
    </article>
  );
}

function DomainCard({ item }: { item: DomainPrepQuestion }): ReactElement {
  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink">{item.focusSkill}</span>
        {item.gapWarning ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-border bg-amber-tint px-2.5 py-0.5 text-[11px] font-semibold text-amber">
            <AlertTriangle className="size-3" aria-hidden="true" /><span>Gap Bridge Needed</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-tint px-2.5 py-0.5 text-[11px] font-semibold text-emerald">
            <CheckCircle2 className="size-3" aria-hidden="true" /><span>Verified Skill</span>
          </span>
        )}
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{item.question}</p>
    </article>
  );
}

function QuestionsToAskSection({ questions }: { questions: readonly string[] }): ReactElement {
  return (
    <section className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 md:flex-row md:items-center">
      <div className="space-y-2">
        <h2 className="font-serif text-xl font-medium text-ink">Questions to Ask the Hiring Manager</h2>
        <ol className="list-decimal space-y-1.5 ps-5 text-sm text-ink-secondary">{questions.map((q) => <li key={q}>{q}</li>)}</ol>
      </div>
      <Link href="/offers" className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-border-strong">
        <span>Model Compensation in /offers</span><ArrowUpRight className="size-3.5 icon-directional text-cobalt" aria-hidden="true" />
      </Link>
    </section>
  );
}

function saveRatingChoice(appId: string, prev: RatingMap, cardId: string, next: CardRating): RatingMap {
  const updated = { ...prev };
  if (updated[cardId] === next) delete updated[cardId];
  else updated[cardId] = next;
  try { window.localStorage.setItem(`ja_prep_ratings_${appId}`, JSON.stringify(updated)); } catch { /* quota */ }
  return updated;
}

export function InterviewPrepStudio({ appId }: { appId: string }): ReactElement {
  const { state } = useAutopilot();
  const matchedApp = state.applications.find((item) => item.id === appId);
  const application = matchedApp ?? state.applications[0] ?? buildFallbackApp(state.baseCv);
  const job = state.jobs.find((item) => item.id === application.jobId) ?? null;
  const dossier = useMemo(() => buildInterviewPrepDossier(state.baseCv, application, job), [state.baseCv, application, job]);
  const [ratings, setRatings] = useState<RatingMap>(() => readRatings(dossier.applicationId));

  useEffect(() => { setRatings(readRatings(dossier.applicationId)); }, [dossier.applicationId]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <StudioHeader dossier={dossier} app={application} isFallback={!matchedApp} />
      <PracticeTimer />
      <section className="space-y-3">
        <h2 className="font-serif text-xl font-medium text-ink">Role-Tailored Behavioral STAR Prompts</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {dossier.behavioralCards.map((card) => (
            <StarCard key={card.id} card={card} rating={ratings[card.id]} onRate={(next) => setRatings((prev) => saveRatingChoice(dossier.applicationId, prev, card.id, next))} />
          ))}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="font-serif text-xl font-medium text-ink">Domain &amp; Technical Deep-Dive</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{dossier.domainQuestions.map((item) => <DomainCard key={item.focusSkill} item={item} />)}</div>
      </section>
      <QuestionsToAskSection questions={dossier.questionsToAsk} />
    </div>
  );
}
