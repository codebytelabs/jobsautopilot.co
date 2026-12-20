export const RELEASE_MODES = [
  'demo',
  'guided_pilot',
  'ashby_opt_in',
  'public_free',
  'public_paid',
] as const;

export type ReleaseMode = (typeof RELEASE_MODES)[number];

const DEFAULT_RELEASE_MODE: ReleaseMode = 'guided_pilot';
const RELEASE_MODE_SET = new Set<string>(RELEASE_MODES);

function readRawReleaseMode(): string | undefined {
  if (typeof process === 'undefined' || !process.env) return undefined;
  return process.env['NEXT_PUBLIC_JA_RELEASE_MODE'] ?? process.env['JA_RELEASE_MODE'];
}

export function parseReleaseMode(raw: string | undefined | null): ReleaseMode {
  if (typeof raw !== 'string') return DEFAULT_RELEASE_MODE;
  const normalized = raw.trim().toLowerCase();
  return RELEASE_MODE_SET.has(normalized) ? (normalized as ReleaseMode) : DEFAULT_RELEASE_MODE;
}

export function getReleaseMode(override?: string | null): ReleaseMode {
  if (override !== undefined) return parseReleaseMode(override);
  return parseReleaseMode(readRawReleaseMode());
}

export function isDemoMode(mode: ReleaseMode = getReleaseMode()): boolean {
  return mode === 'demo';
}

export function isQuickFillEnabled(mode: ReleaseMode = getReleaseMode()): boolean {
  return mode === 'ashby_opt_in';
}

export function isCloudSyncEnabled(mode: ReleaseMode = getReleaseMode()): boolean {
  return mode === 'public_free' || mode === 'public_paid';
}

export function isCheckoutEnabled(mode: ReleaseMode = getReleaseMode()): boolean {
  return mode === 'public_paid';
}

export function isInboundEnabled(mode: ReleaseMode = getReleaseMode()): boolean {
  return mode === 'public_free' || mode === 'public_paid';
}

export function isBackgroundPrepEnabled(mode: ReleaseMode = getReleaseMode()): boolean {
  return mode === 'public_free' || mode === 'public_paid';
}

export function isSourceExportEnabled(mode: ReleaseMode = getReleaseMode()): boolean {
  return mode === 'public_free' || mode === 'public_paid';
}
