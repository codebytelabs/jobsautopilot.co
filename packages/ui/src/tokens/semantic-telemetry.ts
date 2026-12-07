/** Semantic telemetry color grammar shared across Studio, Jobs, Applied, and Autopilot. */
export type TelemetryTone = 'neutral' | 'cobalt' | 'emerald' | 'amber' | 'plum' | 'crimson';

export const TONE_BADGE_CLASSES: Record<TelemetryTone, string> = {
  neutral: 'border-border bg-surface-subtle text-ink-secondary',
  cobalt: 'border-cobalt-border bg-cobalt-tint text-cobalt',
  emerald: 'border-emerald-border bg-emerald-tint text-emerald',
  amber: 'border-amber-border bg-amber-tint text-amber',
  plum: 'border-plum-border bg-plum-tint text-plum',
  crimson: 'border-crimson-border bg-crimson-tint text-crimson',
};

const STAGE_TONE_MAP: ReadonlyMap<string, TelemetryTone> = new Map([
  ['offer', 'emerald'],
  ['accepted', 'emerald'],
  ['screening', 'plum'],
  ['interview', 'plum'],
  ['needs_review', 'amber'],
  ['action_hold', 'amber'],
  ['needs_1_click', 'amber'],
  ['rejected', 'crimson'],
  ['ghost_high', 'crimson'],
  ['sanctioned', 'crimson'],
  ['tailored', 'cobalt'],
  ['auto_applied', 'cobalt'],
  ['submitted', 'cobalt'],
]);

const PROVENANCE_TONE_MAP: Record<
  'verified_fact' | 'skill_bridge' | 'blocked_claim',
  TelemetryTone
> = {
  verified_fact: 'emerald',
  skill_bridge: 'amber',
  blocked_claim: 'crimson',
};

/** Resolve match score (0-100) into semantic telemetry tone, accessible label, and badge classes. */
export function getMatchTone(score: number): {
  tone: TelemetryTone;
  label: string;
  className: string;
} {
  if (score >= 85) {
    return { tone: 'emerald', label: 'Strong Fit', className: TONE_BADGE_CLASSES.emerald };
  }
  if (score >= 70) {
    return { tone: 'cobalt', label: 'Good Fit', className: TONE_BADGE_CLASSES.cobalt };
  }
  if (score >= 55) {
    return { tone: 'amber', label: 'Stretch', className: TONE_BADGE_CLASSES.amber };
  }
  return { tone: 'neutral', label: 'Low Fit', className: TONE_BADGE_CLASSES.neutral };
}

/** Resolve application pipeline stage into semantic telemetry tone and badge classes. */
export function getStageTone(stage: string): { tone: TelemetryTone; className: string } {
  const key = stage.trim().toLowerCase();
  const tone = STAGE_TONE_MAP.get(key) ?? 'neutral';
  const baseClass = TONE_BADGE_CLASSES[tone];
  const className = tone === 'amber' ? `${baseClass} ring-1 ring-amber-ring/40` : baseClass;
  return { tone, className };
}

/** Resolve CV fact provenance classification into semantic badge classes. */
export function getProvenanceTone(
  kind: 'verified_fact' | 'skill_bridge' | 'blocked_claim',
): string {
  return TONE_BADGE_CLASSES[PROVENANCE_TONE_MAP[kind]];
}
