import { visaGuidance } from '@ja/core/product';
import { guardPublicTool } from '../rate-limit';

export const runtime = 'nodejs';

const LIMIT_PER_MIN = 30;

type SponsorFixture = {
  legalName: string;
  countryCode: string;
  status: 'verified_sponsor' | 'historical_sponsor' | 'sanctioned_employer';
  registry: string;
  lastSynced: string;
};

const SPONSOR_FIXTURES: readonly SponsorFixture[] = [
  {
    legalName: 'Northbridge Analytics Ltd',
    countryCode: 'GB',
    status: 'verified_sponsor',
    registry: 'UK_HOME_OFFICE',
    lastSynced: '2026-12-01T00:00:00Z',
  },
  {
    legalName: 'Cascade Data Inc',
    countryCode: 'US',
    status: 'verified_sponsor',
    registry: 'US_USCIS',
    lastSynced: '2026-11-28T00:00:00Z',
  },
  {
    legalName: 'Dustbowl Labour Pty Ltd',
    countryCode: 'AU',
    status: 'sanctioned_employer',
    registry: 'AU_ABF_SANCTIONED',
    lastSynced: '2026-11-20T00:00:00Z',
  },
  {
    legalName: 'KvK Horizon BV',
    countryCode: 'NL',
    status: 'historical_sponsor',
    registry: 'NL_IND',
    lastSynced: '2026-11-15T00:00:00Z',
  },
];

export async function POST(request: Request): Promise<Response> {
  const blocked = guardPublicTool(request, 'visa-search', LIMIT_PER_MIN);
  if (blocked) return blocked;

  const body = (await readJsonBody(request)) as { q?: string; country?: string } | null;
  const query = normalizeQuery(body?.q ?? '');
  if (query.length < 2) {
    return Response.json({ error: { code: 'QUERY_TOO_SHORT', message: 'Enter at least 2 characters' } }, { status: 400 });
  }

  const country = normalizeCountry(body?.country);
  const matches = searchFixtures(query, country);
  const compassExplainer =
    country === 'SG' ? visaGuidance('SG', false) : matches.some((m) => m.countryCode === 'SG') ? visaGuidance('SG', false) : null;

  return Response.json({
    query,
    country: country ?? 'ALL',
    matches,
    compass_explainer: compassExplainer,
    source: 'fixture',
    note: 'Offline sponsor fixture list for public preview. No live registry fetch.',
  });
}

function searchFixtures(query: string, country: string | null): SponsorFixture[] {
  const needle = query.toLowerCase();
  return SPONSOR_FIXTURES.filter((row) => {
    if (country && row.countryCode !== country) return false;
    return row.legalName.toLowerCase().includes(needle);
  });
}

function normalizeQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

function normalizeCountry(raw: string | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  return code.length === 2 ? code : null;
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}