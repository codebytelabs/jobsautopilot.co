export type LiveAtsProvider = 'Greenhouse' | 'Lever' | 'Ashby' | 'SmartRecruiters' | 'Recruitee';

export interface LiveJobDto {
  id: string;
  title: string;
  company: string;
  location: string;
  countryCode: string;
  workMode: 'remote' | 'hybrid' | 'onsite';
  atsProvider: LiveAtsProvider;
  sourceUrl: string;
  summary: string;
  skills: string[];
  visaFriendly: boolean;
  postedAgo: string;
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
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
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