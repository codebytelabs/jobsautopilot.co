import { type CanonicalArchetypeId } from '@ja/core/country';
import {
  AutopilotWorkspaceStateSchema,
  type AutopilotWorkspaceState,
  type BaseCvProfile,
  type ProfileLoop,
} from '@ja/core/types';
import { INITIAL_AUTOPILOT_STATE } from '../../lib/autopilot/seed-state';

const STORAGE_KEY = 'ja_autopilot_v2_state';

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
    const parsed = AutopilotWorkspaceStateSchema.safeParse(JSON.parse(raw));
    if (parsed.success) base = parsed.data;
  }
  const next: AutopilotWorkspaceState = { ...base, baseCv, loops: loops.length > 0 ? loops : base.loops };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export async function parseCvFile(
  file: File,
): Promise<{ ok: true; baseCv: BaseCvProfile; loops: ProfileLoop[] } | { ok: false }> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/public/cv/parse', { method: 'POST', body: form });
  const json = (await res.json()) as { ok?: boolean; baseCv?: BaseCvProfile; suggestedLoops?: ProfileLoop[] };
  if (!res.ok || !json.ok || !json.baseCv) return { ok: false };
  return { ok: true, baseCv: json.baseCv, loops: json.suggestedLoops ?? [] };
}
