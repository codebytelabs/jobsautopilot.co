import type { PostingEvidence } from '@ja/core/types';

export type LiveAtsProvider = 'Greenhouse' | 'Lever' | 'Ashby' | 'SmartRecruiters' | 'Recruitee';

export type IndustryVertical =
  | 'all'
  | 'software_ai'
  | 'finance_fintech'
  | 'product_design'
  | 'marketing_media'
  | 'operations_logistics'
  | 'healthcare_biotech'
  | 'climate_energy'
  | 'global_remote';

export type NonAllVertical = Exclude<IndustryVertical, 'all'>;

export const INDUSTRY_VERTICALS: readonly NonAllVertical[] = [
  'software_ai',
  'finance_fintech',
  'product_design',
  'marketing_media',
  'operations_logistics',
  'healthcare_biotech',
  'climate_energy',
  'global_remote',
];

export interface CustomBoardSpec {
  readonly company: string;
  readonly provider: LiveAtsProvider;
  readonly slug: string;
  readonly vertical: NonAllVertical;
}

export interface LiveJobDto {
  id: string;
  title: string;
  company: string;
  location: string;
  countryCode: string;
  workMode: 'remote' | 'hybrid' | 'onsite';
  atsProvider: LiveAtsProvider | 'Direct';
  sourceUrl: string;
  summary: string;
  skills: string[];
  visaFriendly: boolean;
  postedAgo: string;
  postedDaysAgo?: number;
  isFresh?: boolean;
  industryVertical?: NonAllVertical;
  posting?: PostingEvidence;
}

export interface LiveBoardStatus {
  company: string;
  ok: boolean;
  count: number;
}

export interface LiveJobsResponse {
  ok: boolean;
  fetchedAt: string;
  boards: LiveBoardStatus[];
  jobs: LiveJobDto[];
  vertical?: IndustryVertical;
  totalCatalogBoards?: number;
  freshCount: number;
  staleFilteredCount: number;
  maxAgeDays: number;
  verticalCounts?: Record<string, number>;
}

export type LiveJobsPayload = LiveJobsResponse;

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

export function isIndustryVertical(value: unknown): value is IndustryVertical {
  if (value === 'all') return true;
  return typeof value === 'string' && (INDUSTRY_VERTICALS as readonly string[]).includes(value);
}

export function isLiveJobDto(value: unknown): value is LiveJobDto {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    isString(row.id) &&
    isString(row.title) &&
    isString(row.company) &&
    isString(row.sourceUrl) &&
    row.sourceUrl.startsWith('https://') &&
    Array.isArray(row.skills) &&
    typeof row.visaFriendly === 'boolean'
  );
}
