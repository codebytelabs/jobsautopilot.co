import type { CanonicalArchetypeId } from '@ja/core/country';
import {
  AutopilotWorkspaceStateSchema,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type CvVisualTheme,
  type ProfileLoop,
} from '@ja/core/types';
import { createCleanWorkspaceState } from '../../lib/autopilot/seed-state';
import { tryParseResumeLocally } from '../../lib/cv/extract-client-cv';

const STORAGE_KEY = 'ja_autopilot_v2_state';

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
  archetypeId: 'eu_dach_a4',
  theme: 'classic_engineering',
  regionLabel: 'Worldwide Remote',
};

export const HERO_COPY = {
  badge: 'Borderless Career Studio · Human-in-the-Loop',
  headlineLead: 'One Base CV.',
  headlineAccent: 'Put your entire job hunt on Autopilot.',
  description:
    'Tailor your real experience to any country format in seconds, track active boards, and quick-fill applications — you always click Submit.',
  dropTitle: 'Drop your CV (.pdf, .docx, .txt) or click to browse',
  dropHint: 'Parsed locally on-device — opens straight into your Studio',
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

const MAX_UPLOAD_BYTES = Math.floor(4.4 * 1024 * 1024);

export type ParseCvFileResult =
  | { ok: true; baseCv: BaseCvProfile; loops: ProfileLoop[]; charCount: number }
  | { ok: false; message: string };

export async function parseCvFile(file: File): Promise<ParseCvFileResult> {
  if (file.size === 0) return { ok: false, message: 'That file is empty (0 bytes).' };
  const local = await tryParseResumeLocally(file);
  if (local.handled) {
    return local.ok
      ? { ok: true, baseCv: local.baseCv, loops: local.loops, charCount: local.charCount }
      : { ok: false, message: local.message };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: 'PDF exceeds 4.4 MB upload limit — export a lighter text-based PDF or .docx.' };
  }
  const form = new FormData();
  form.append('file', file);
  try {
    const res = await fetch('/api/public/cv/parse', { method: 'POST', body: form });
    if (res.status === 413) {
      return { ok: false, message: 'File exceeds 4.4 MB upload limit — remove embedded images or export a lighter PDF/DOCX.' };
    }
    const json = (await res.json()) as {
      ok?: boolean; baseCv?: BaseCvProfile; suggestedLoops?: ProfileLoop[]; charCount?: number; message?: string;
    };
    if (!res.ok || !json.ok || !json.baseCv) {
      return { ok: false, message: json.message ?? 'Could not parse that file. Try a text-based PDF or DOCX.' };
    }
    return { ok: true, baseCv: json.baseCv, loops: json.suggestedLoops ?? [], charCount: json.charCount ?? 0 };
  } catch {
    return { ok: false, message: 'Could not read that file. Try a text-based PDF, DOCX, or TXT resume.' };
  }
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
