import { CV_ARCHETYPES } from '@ja/core/country';

export interface LiveSnapshot {
  readonly ok: boolean;
  readonly freshRoles: number | null;
  readonly totalActiveRoles: number | null;
  readonly activeBoards: number | null;
  readonly catalogBoards: number | null;
  readonly stalePurged: number | null;
  readonly maxAgeDays: number;
  readonly fetchedAt: string | null;
}

export interface MetricCardData {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly tone?: 'default' | 'cobalt' | 'emerald';
}

export const ARCHETYPE_COUNT = Object.keys(CV_ARCHETYPES).length;
export const RENDERCV_THEME_COUNT = 5;

export const WEDGE_CARDS = [
  { competitor: 'AIApply', gap: 'Publicly reported inbox-lockout and recurring-charge complaints around proxy-routed application threads.', response: 'Candidates apply via their own browser and email with zero auto-renew Sprint Passes.', href: '/compare/aiapply' },
  { competitor: 'Kickresume', gap: 'Reported mid-cycle AI caps on "unlimited" tiers and two-column layouts that scramble legacy ATS parsers.', response: 'Explicit published export caps and 5 single-column RenderCV-inspired ATS layouts.', href: '/compare/kickresume' },
  { competitor: 'Jobright', gap: 'US-centric discovery bias and gated post-login pricing obscure true cost for global candidates.', response: 'Upfront public pricing, Letter/A4 global archetypes, and India PPP checkout support.', href: '/compare/jobright' },
] as const;

export const MARKET_COMPS = [
  { company: 'AIApply', capital: '$546K', source: 'Haatch SH01 filing', wedge: 'Proxy email & subscription lock-in vs user-owned inbox + Sprint Passes.' },
  { company: 'Simplify', capital: '$4.2M', source: 'YC / Seed reported', wedge: 'Autofill extension vs fact-locked multi-region CV compiler + Role Loops.' },
  { company: 'Jobright', capital: "$7.7M · $10M ARR (Oct '26)", source: 'Public press reports', wedge: 'US-first feed vs borderless Letter/A4 archetypes & PPP pricing.' },
  { company: 'Teal', capital: '$7.5M', source: 'Series A reported', wedge: 'Resume tracker SaaS vs live ATS freshness gate + Guided Apply Kit.' },
] as const;

export const PRE_SEED_MILESTONES = [
  { gate: '200–500 WAU', title: 'Active Weekly Candidates', detail: 'Repeat job seekers running parallel Role Loops across two or more global regions.' },
  { gate: '20–50 Paid Passes', title: 'Sprint Pass Conversion', detail: 'Verified paid demand for non-renewing $39 / $79 Sprint Passes and PPP Starter plans.' },
  { gate: '5–10 Callbacks', title: 'Interview Signal', detail: 'Candidate-reported interview callbacks tied to fact-locked tailored CV packets.' },
] as const;

export const ENGINE_MOATS = [
  { tag: 'Input Integrity', title: 'Posting Prompt-Injection Guard', detail: 'Strips hidden HTML/CSS blocks, zero-width and bidi controls, and Unicode Tag characters (U+E0000–U+E007F), while flagging mixed-script homoglyphs and agent-targeted instructions before text enters matching.' },
  { tag: 'Eligibility', title: 'Verbatim Work-Auth Eligibility Gate', detail: 'Extracts exact citizenship, permanent-residency, security-clearance, and no-sponsorship clauses verbatim from postings, and warns on high-risk sectors when silence cannot be treated as permission.' },
  { tag: 'Human Voice', title: 'Echo-Trap & AI-Cliché Detector', detail: 'Flags 5+ word job-description phrase lifts, echoed informal posting buzzwords, and common AI cover-letter clichés to keep drafts specific, forward-looking, and interview-defensible.' },
  { tag: 'Export Safety', title: 'Post-Export PDF ATS Verifier', detail: 'Runs deterministic pdf-lib inspection on every exported PDF for valid structure, readable text layer/fonts, page budget, and upload size limits, emitting X-ATS-Verified, X-ATS-Parse-Score, and X-ATS-Page-Count headers.' },
] as const;

export const PROOF_LINKS = [
  { href: '/api/public/status', label: 'Live Status API' },
  { href: '/api/public/digest-preview', label: 'Digest Preview API' },
  { href: '/api/public/jobs/live', label: 'Live ATS Feed JSON' },
  { href: '/api/public/cv/templates?format=tex&archetype=americas_letter', label: 'LaTeX Starter API' },
  { href: 'https://github.com/codebytelabs/jobsautopilot.co/blob/main/services/engine/app/tailoring/eval_cli.py', label: '160-Case Fact-Lock Eval' },
  { href: 'https://github.com/codebytelabs/jobsautopilot.co/blob/main/evals/datasets/150_fabrication_adversarial.jsonl', label: 'Adversarial Eval Dataset' },
] as const;

export const fmt = (value: number | null): string =>
  value === null ? 'Unavailable' : value.toLocaleString('en-US');

export function buildMetricCards(snapshot: LiveSnapshot): readonly MetricCardData[] {
  const rolesDetail = snapshot.ok && snapshot.totalActiveRoles !== null
    ? `${fmt(snapshot.totalActiveRoles)} total active within ${snapshot.maxAgeDays}d`
    : 'Live ATS feed temporarily unreachable; no fallback counts fabricated.';
  const boardsDetail = snapshot.ok && snapshot.catalogBoards !== null
    ? `Responding live of ${fmt(snapshot.catalogBoards)} cataloged boards`
    : 'Live ATS health check unavailable right now.';
  const staleDetail = snapshot.ok
    ? `Ghost roles older than ${snapshot.maxAgeDays}d dropped automatically`
    : 'Freshness filter status unavailable right now.';

  return [
    { label: 'Fresh Verified Roles', value: fmt(snapshot.freshRoles), detail: rolesDetail, tone: 'cobalt' },
    { label: 'Active ATS Boards', value: fmt(snapshot.activeBoards), detail: boardsDetail },
    { label: 'Stale Ghosts Purged', value: fmt(snapshot.stalePurged), detail: staleDetail },
    { label: 'RenderCV Themes', value: String(RENDERCV_THEME_COUNT), detail: 'Single-column ATS layouts (PDF, DOCX, LaTeX, YAML)' },
    { label: 'Regional Archetypes', value: String(ARCHETYPE_COUNT), detail: 'Americas, UK, EU, MENA, APAC, Oceania & Universal' },
    { label: 'Gross Margin Target', value: '~95%', detail: 'Target at $0 GPU burn using serverless + API inference', tone: 'emerald' },
  ];
}
