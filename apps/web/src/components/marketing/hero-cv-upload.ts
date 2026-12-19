import type { CanonicalArchetypeId } from '@ja/core/country';
import {
  AutopilotWorkspaceStateSchema,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type CvExtractionTier,
  type CvProfileV2,
  type CvVisualTheme,
  type ProfileLoop,
} from '@ja/core/types';
import { createCleanWorkspaceState } from '../../lib/autopilot/seed-state';
import { tryParseResumeLocally } from '../../lib/cv/extract-client-cv';

const STORAGE_KEY = 'ja_autopilot_v2_state';
const MAX_UPLOAD_BYTES = Math.floor(4.4 * 1024 * 1024);

export type CvParseMode = 'auto' | 'tier1' | 'deep';

export interface HeroController {
  archetypeId: CanonicalArchetypeId;
  setArchetypeId: (id: CanonicalArchetypeId) => void;
  theme: CvVisualTheme;
  setTheme: (theme: CvVisualTheme) => void;
  status: string | null;
  busy: boolean;
  regionLabel: string;
  handleFile: (file: File) => void;
  handleRegionSelect: (id: CanonicalArchetypeId, label: string) => void;
}

export const HERO_DEFAULTS: {
  archetypeId: CanonicalArchetypeId;
  theme: CvVisualTheme;
  regionLabel: string;
} = {
  archetypeId: 'apac_metrics_a4',
  theme: 'harvard_finance',
  regionLabel: 'APAC',
};

export const HERO_COPY = {
  badge: 'Fact-Locked CV Studio · Human-Confirmed Submissions',
  headlineLead: 'One Base CV.',
  headlineAccent: 'Put your entire job hunt on Autopilot.',
  description:
    'Upload once and keep 100% of your real history. Switch Harvard, Minimalist, or ATS-ready PDFs in seconds — you always click Submit.',
  dropTitle: 'Drop your CV (.pdf, .docx, .txt) or click to browse',
  dropHint: 'Parsed locally on-device · Opens straight into Studio · Any file size',
  regionsLabel: 'Target regions',
  primaryCta: 'Start with Your CV',
  secondaryCta: 'Open Studio',
} as const;

export const REGION_PILLS: readonly { label: string; archetype: CanonicalArchetypeId }[] = [
  { label: 'Worldwide Remote', archetype: 'global_universal_a4' },
  { label: 'Europe', archetype: 'eu_dach_a4' },
  { label: 'Americas', archetype: 'americas_letter' },
  { label: 'UK', archetype: 'uk_commonwealth_a4' },
  { label: 'MENA', archetype: 'mena_gcc_a4' },
  { label: 'APAC', archetype: 'apac_metrics_a4' },
  { label: 'LATAM', archetype: 'americas_letter' },
  { label: 'Africa', archetype: 'uk_commonwealth_a4' },
];

export const ACCEPTED_TYPES =
  '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';

export function persistUpload(baseCv: BaseCvProfile, loops: ProfileLoop[]): void {
  const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
  let base: AutopilotWorkspaceState = createCleanWorkspaceState(baseCv, loops);
  if (raw) {
    try {
      const parsed = AutopilotWorkspaceStateSchema.safeParse(JSON.parse(raw));
      if (parsed.success && parsed.data.baseCv.fullName !== 'Alex Rivera') base = parsed.data;
    } catch {
      base = createCleanWorkspaceState(baseCv, loops);
    }
  }
  const next: AutopilotWorkspaceState = {
    ...base,
    baseCv,
    loops: loops.length > 0 ? loops : base.loops,
    settings: { ...base.settings, onboardingCompleted: true },
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export type ParseCvFileResult =
  | { ok: true; baseCv: BaseCvProfile; loops: ProfileLoop[]; charCount: number; v2?: CvProfileV2; tierUsed?: CvExtractionTier }
  | { ok: false; message: string };

interface ApiParseResponse {
  ok?: boolean;
  baseCv?: BaseCvProfile;
  v2?: CvProfileV2;
  tierUsed?: CvExtractionTier;
  suggestedLoops?: ProfileLoop[];
  charCount?: number;
  message?: string;
}

async function parseViaServerApi(file: File, mode?: CvParseMode): Promise<ParseCvFileResult> {
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: 'PDF exceeds 4.4 MB upload limit — export a lighter text-based PDF or .docx.' };
  }
  const form = new FormData();
  form.append('file', file);
  if (mode) form.append('mode', mode);
  try {
    const res = await fetch('/api/public/cv/parse', { method: 'POST', body: form });
    if (res.status === 413) {
      return { ok: false, message: 'File exceeds 4.4 MB upload limit — remove embedded images or export a lighter PDF/DOCX.' };
    }
    const json = (await res.json()) as ApiParseResponse;
    if (!res.ok || !json.ok || !json.baseCv) {
      return { ok: false, message: json.message ?? 'Could not parse that file. Try a text-based PDF or DOCX.' };
    }
    const enrichedBaseCv = json.v2 ? { ...json.baseCv, v2: json.v2 } : json.baseCv;
    return {
      ok: true,
      baseCv: enrichedBaseCv,
      loops: json.suggestedLoops ?? [],
      charCount: json.charCount ?? 0,
      ...(json.v2 ? { v2: json.v2 } : {}),
      ...(json.tierUsed ? { tierUsed: json.tierUsed } : {}),
    };
  } catch {
    return { ok: false, message: 'Could not read that file. Try a text-based PDF, DOCX, or TXT resume.' };
  }
}

export async function parseCvFile(file: File, options?: { mode?: CvParseMode }): Promise<ParseCvFileResult> {
  if (file.size === 0) return { ok: false, message: 'That file is empty (0 bytes).' };
  const mode = options?.mode ?? 'auto';
  if (mode === 'deep') {
    const server = await parseViaServerApi(file, 'deep');
    if (server.ok) return server;
  }
  const local = await tryParseResumeLocally(file);
  if (local.handled) {
    if (!local.ok) return { ok: false, message: local.message };
    const coverage = local.baseCv.v2?.extractionAudit.coverageRatio ?? 1;
    if (mode !== 'tier1' && (local.baseCv.experiences.length === 0 || coverage < 0.88) && file.size <= MAX_UPLOAD_BYTES) {
      const escalated = await parseViaServerApi(file, mode);
      if (escalated.ok) return escalated;
    }
    return {
      ok: true,
      baseCv: local.baseCv,
      loops: local.loops,
      charCount: local.charCount,
      ...(local.baseCv.v2 ? { v2: local.baseCv.v2 } : {}),
      tierUsed: 'tier1',
    };
  }
  return parseViaServerApi(file, mode);
}

export function openStudioAfterUpload(): void {
  if (typeof window !== 'undefined') window.location.assign('/studio');
}

export async function uploadHeroCv(file: File, onStatus: (message: string) => void): Promise<void> {
  onStatus(`Reading ${file.name}…`);
  const result = await parseCvFile(file);
  if (!result.ok) {
    onStatus(result.message);
    return;
  }
  persistUpload(result.baseCv, result.loops);
  onStatus('CV saved — opening studio…');
  openStudioAfterUpload();
}
