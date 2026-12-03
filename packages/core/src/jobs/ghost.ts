export type GhostRisk = 'low' | 'medium' | 'high';

export interface GhostInput {
  ageDays: number;
  repostCount: number;
  aggregatorOnly: boolean;
  text: string;
  specificity: number;
  hasSalary: boolean;
  hasHiringManager: boolean;
  directAtsUpdatedDays: number | null;
  hasReplyTelemetry: boolean;
}

export interface GhostResult {
  score: number;
  risk: GhostRisk;
  penalty: number;
  reasons: string[];
}

const EVERGREEN = ['talent pool', 'future opportunities', 'always hiring'] as const;
const SCAM = ['pay to apply', 'telegram', 'whatsapp', 'commission-only'] as const;

export function scoreGhost(input: GhostInput): GhostResult {
  const reasons = collectReasons(input);
  const score = clamp(reasons.reduce((sum, reason) => sum + reason.points, 0));
  const risk = riskBand(score);
  return { score, risk, penalty: penaltyFor(risk), reasons: phrase(reasons, risk) };
}

interface Signal {
  points: number;
  text: string;
}

function collectReasons(input: GhostInput): Signal[] {
  return [
    ageSignal(input.ageDays),
    input.repostCount >= 2 ? { points: 20, text: 'Reposted at least twice' } : null,
    input.aggregatorOnly ? { points: 15, text: 'Listed away from the company ATS' } : null,
    evergreenSignal(input.text),
    input.specificity < 0.35 ? { points: 15, text: 'Low job-description specificity' } : null,
    scamSignal(input.text),
    input.hasSalary ? { points: -15, text: 'Salary range is disclosed' } : null,
    input.hasHiringManager ? { points: -10, text: 'Names a hiring context' } : null,
    freshAts(input.directAtsUpdatedDays),
    input.hasReplyTelemetry ? { points: -10, text: 'Anonymized reply telemetry is positive' } : null,
  ].filter((item): item is Signal => item !== null);
}

function ageSignal(ageDays: number): Signal | null {
  if (ageDays > 60) return { points: 25, text: 'Open more than 60 days' };
  if (ageDays > 45) return { points: 18, text: 'Open more than 45 days' };
  if (ageDays > 30) return { points: 10, text: 'Open more than 30 days' };
  return null;
}

function evergreenSignal(text: string): Signal | null {
  const haystack = text.toLowerCase();
  return EVERGREEN.some((phrase) => haystack.includes(phrase))
    ? { points: 20, text: 'Evergreen wording' }
    : null;
}

function scamSignal(text: string): Signal | null {
  const haystack = text.toLowerCase();
  return SCAM.some((phrase) => haystack.includes(phrase))
    ? { points: 30, text: 'Contact or pay pattern needs caution' }
    : null;
}

function freshAts(days: number | null): Signal | null {
  if (days === null || days >= 7) return null;
  return { points: -15, text: 'Direct ATS updated within 7 days' };
}

function phrase(signals: readonly Signal[], risk: GhostRisk): string[] {
  const details = signals.map((signal) => signal.text);
  if (risk !== 'high') return details;
  return ['High ghost-job risk signals', ...details];
}

function riskBand(score: number): GhostRisk {
  if (score >= 60) return 'high';
  if (score >= 30) return 'medium';
  return 'low';
}

function penaltyFor(risk: GhostRisk): number {
  if (risk === 'high') return -20;
  if (risk === 'medium') return -10;
  return 0;
}

function clamp(score: number): number {
  return Math.max(0, Math.min(100, score));
}
