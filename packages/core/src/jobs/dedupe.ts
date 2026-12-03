import { canonicalMaterial, sha256Hex } from './text';

export const SOURCE_RANK = {
  company_ats: 4,
  gov_portal: 3,
  licensed_aggregator: 2,
  user_import: 1,
} as const;

export type JobSource = keyof typeof SOURCE_RANK;

export interface CanonicalInput {
  company: string;
  title: string;
  countryCode: string;
  cityOrRemote: string;
  source: JobSource;
  applyUrl: string;
  sourceId: string;
  seenAtMs: number;
}

export interface MergedPosting {
  canonicalKey: string;
  applyUrl: string;
  sourceIds: string[];
  repostCount: number;
}

const MERGE_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

export async function canonicalKey(input: CanonicalInput): Promise<string> {
  const material = canonicalMaterial(input.company, input.title, input.countryCode, input.cityOrRemote);
  return sha256Hex(material);
}

export async function mergePostings(inputs: readonly CanonicalInput[]): Promise<MergedPosting[]> {
  const groups = new Map<string, CanonicalInput[]>();
  for (const input of inputs) {
    const key = await canonicalKey(input);
    const bucket = groups.get(key) ?? [];
    bucket.push(input);
    groups.set(key, bucket);
  }
  return [...groups.entries()].map(([key, bucket]) => mergeBucket(key, bucket));
}

function mergeBucket(key: string, bucket: readonly CanonicalInput[]): MergedPosting {
  const ordered = [...bucket].sort((left, right) => left.seenAtMs - right.seenAtMs);
  const windowed = ordered.filter((item) => withinWindow(ordered[0], item));
  const winner = [...windowed].sort((left, right) => SOURCE_RANK[right.source] - SOURCE_RANK[left.source])[0];
  return {
    canonicalKey: key,
    applyUrl: winner?.applyUrl ?? '',
    sourceIds: windowed.map((item) => item.sourceId),
    repostCount: Math.max(0, windowed.length - 1),
  };
}

function withinWindow(first: CanonicalInput | undefined, item: CanonicalInput): boolean {
  if (!first) return false;
  return Math.abs(item.seenAtMs - first.seenAtMs) <= MERGE_WINDOW_MS;
}
