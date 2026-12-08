import type { CanonicalArchetypeId } from '@ja/core/country';
import {
  AutopilotWorkspaceStateSchema,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type CvVisualTheme,
  type ProfileLoop,
} from '@ja/core/types';
import { INITIAL_AUTOPILOT_STATE } from '../../lib/autopilot/seed-state';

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
  headlineLead: 'One Base CV. Tailored to any country & role.',
  headlineAccent: 'Put your entire job hunt on Autopilot.',
  description:
    '24/7 Discovery & Fact-Locked Tailoring + 1-Click Human-in-the-Loop Extension Quick-Fill (You always click Submit) — regional CV formats and zero invented resume claims.',
  dropTitle: 'Drop your CV (.pdf / .docx / .txt)',
  dropHint: 'or click to browse — parsed locally, then opens your studio',
  sampleLink: 'or try the sample senior CV in guided 30s setup',
  regionsLabel: 'Target anywhere',
  primaryCta: 'Launch 3-Pane Studio',
  secondaryCta: 'Guided 30s setup',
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
  let base: AutopilotWorkspaceState = INITIAL_AUTOPILOT_STATE;
  if (raw) {
    try {
      const parsed = AutopilotWorkspaceStateSchema.safeParse(JSON.parse(raw));
      if (parsed.success) base = parsed.data;
    } catch {
      base = INITIAL_AUTOPILOT_STATE;
    }
  }
  const next: AutopilotWorkspaceState = { ...base, baseCv, loops: loops.length > 0 ? loops : base.loops };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export async function parseCvFile(
  file: File,
): Promise<{ ok: true; baseCv: BaseCvProfile; loops: ProfileLoop[] } | { ok: false }> {
  const form = new FormData();
  form.append('file', file);
  try {
    const res = await fetch('/api/public/cv/parse', { method: 'POST', body: form });
    if (!res.ok) return { ok: false };
    const json = (await res.json()) as { ok?: boolean; baseCv?: BaseCvProfile; suggestedLoops?: ProfileLoop[] };
    if (!json.ok || !json.baseCv) return { ok: false };
    return { ok: true, baseCv: json.baseCv, loops: json.suggestedLoops ?? [] };
  } catch {
    return { ok: false };
  }
}

export function openStudioAfterUpload(): void {
  if (typeof window !== 'undefined') window.location.assign('/studio');
}

export async function uploadHeroCv(file: File, onStatus: (message: string) => void): Promise<void> {
  onStatus(`Reading ${file.name}…`);
  const result = await parseCvFile(file);
  if (!result.ok) {
    onStatus('Could not parse that file. Try a text-based PDF or DOCX.');
    return;
  }
  persistUpload(result.baseCv, result.loops);
  onStatus('CV saved — opening studio…');
  openStudioAfterUpload();
}
