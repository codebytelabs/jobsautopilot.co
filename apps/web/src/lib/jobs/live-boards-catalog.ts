import {
  INDUSTRY_VERTICALS,
  type CustomBoardSpec,
  type IndustryVertical,
  type LiveAtsProvider,
  type NonAllVertical,
} from './live-types';

export interface BoardSpec {
  readonly company: string;
  readonly provider: LiveAtsProvider;
  readonly slug: string;
  readonly vertical: NonAllVertical;
  readonly leverRegion?: 'us' | 'eu';
}

export const LIVE_BOARDS: readonly BoardSpec[] = [
  // Software & AI (16)
  { company: 'Anthropic', provider: 'Greenhouse', slug: 'anthropic', vertical: 'software_ai' },
  { company: 'OpenAI', provider: 'Ashby', slug: 'openai', vertical: 'software_ai' },
  { company: 'Cloudflare', provider: 'Greenhouse', slug: 'cloudflare', vertical: 'software_ai' },
  { company: 'Datadog', provider: 'Greenhouse', slug: 'datadog', vertical: 'software_ai' },
  { company: 'Databricks', provider: 'Greenhouse', slug: 'databricks', vertical: 'software_ai' },
  { company: 'MongoDB', provider: 'Greenhouse', slug: 'mongodb', vertical: 'software_ai' },
  { company: 'Linear', provider: 'Ashby', slug: 'linear', vertical: 'software_ai' },
  { company: 'Supabase', provider: 'Ashby', slug: 'supabase', vertical: 'software_ai' },
  { company: 'Vercel', provider: 'Greenhouse', slug: 'vercel', vertical: 'software_ai' },
  { company: 'Scale AI', provider: 'Greenhouse', slug: 'scaleai', vertical: 'software_ai' },
  { company: 'Cohere', provider: 'Ashby', slug: 'cohere', vertical: 'software_ai' },
  { company: 'Hugging Face', provider: 'Ashby', slug: 'huggingface', vertical: 'software_ai' },
  { company: 'Mistral AI', provider: 'Lever', slug: 'mistral', vertical: 'software_ai', leverRegion: 'eu' },
  { company: 'Palantir', provider: 'Lever', slug: 'palantir', vertical: 'software_ai' },
  { company: 'GitLab', provider: 'Greenhouse', slug: 'gitlab', vertical: 'software_ai' },
  { company: 'HashiCorp', provider: 'Greenhouse', slug: 'hashicorp', vertical: 'software_ai' },
  // Finance & FinTech (14)
  { company: 'Stripe', provider: 'Greenhouse', slug: 'stripe', vertical: 'finance_fintech' },
  { company: 'Adyen', provider: 'Lever', slug: 'adyen', vertical: 'finance_fintech', leverRegion: 'eu' },
  { company: 'Ramp', provider: 'Ashby', slug: 'ramp', vertical: 'finance_fintech' },
  { company: 'Brex', provider: 'Greenhouse', slug: 'brex', vertical: 'finance_fintech' },
  { company: 'Plaid', provider: 'Lever', slug: 'plaid', vertical: 'finance_fintech' },
  { company: 'Wise', provider: 'SmartRecruiters', slug: 'Wise', vertical: 'finance_fintech' },
  { company: 'Revolut', provider: 'Greenhouse', slug: 'revolut', vertical: 'finance_fintech' },
  { company: 'Monzo', provider: 'Greenhouse', slug: 'monzo', vertical: 'finance_fintech' },
  { company: 'Mollie', provider: 'Recruitee', slug: 'mollie', vertical: 'finance_fintech' },
  { company: 'Nubank', provider: 'Greenhouse', slug: 'nubank', vertical: 'finance_fintech' },
  { company: 'Razorpay', provider: 'Greenhouse', slug: 'razorpay', vertical: 'finance_fintech' },
  { company: 'Klarna', provider: 'Lever', slug: 'klarna', vertical: 'finance_fintech', leverRegion: 'eu' },
  { company: 'Coinbase', provider: 'Greenhouse', slug: 'coinbase', vertical: 'finance_fintech' },
  { company: 'Mercury', provider: 'Greenhouse', slug: 'mercury', vertical: 'finance_fintech' },
  // Product & Design (14)
  { company: 'Figma', provider: 'Greenhouse', slug: 'figma', vertical: 'product_design' },
  { company: 'Notion', provider: 'Ashby', slug: 'notion', vertical: 'product_design' },
  { company: 'Canva', provider: 'SmartRecruiters', slug: 'Canva', vertical: 'product_design' },
  { company: 'Miro', provider: 'Greenhouse', slug: 'miro', vertical: 'product_design' },
  { company: 'Framer', provider: 'Ashby', slug: 'framer', vertical: 'product_design' },
  { company: 'Webflow', provider: 'Greenhouse', slug: 'webflow', vertical: 'product_design' },
  { company: 'Loom', provider: 'Ashby', slug: 'loom', vertical: 'product_design' },
  { company: 'Pitch', provider: 'Recruitee', slug: 'pitch', vertical: 'product_design' },
  { company: 'Sketch', provider: 'Recruitee', slug: 'sketch', vertical: 'product_design' },
  { company: 'Airtable', provider: 'Greenhouse', slug: 'airtable', vertical: 'product_design' },
  { company: 'Grammarly', provider: 'Greenhouse', slug: 'grammarly', vertical: 'product_design' },
  { company: 'Duolingo', provider: 'Greenhouse', slug: 'duolingo', vertical: 'product_design' },
  { company: 'Pinterest', provider: 'Greenhouse', slug: 'pinterest', vertical: 'product_design' },
  { company: 'Retool', provider: 'Greenhouse', slug: 'retool', vertical: 'product_design' },
  // Marketing & Media (14)
  { company: 'Spotify', provider: 'Lever', slug: 'spotify', vertical: 'marketing_media' },
  { company: 'Netflix', provider: 'Lever', slug: 'netflix', vertical: 'marketing_media' },
  { company: 'HubSpot', provider: 'Greenhouse', slug: 'hubspot', vertical: 'marketing_media' },
  { company: 'Klaviyo', provider: 'Greenhouse', slug: 'klaviyo', vertical: 'marketing_media' },
  { company: 'Hootsuite', provider: 'Greenhouse', slug: 'hootsuite', vertical: 'marketing_media' },
  { company: 'Buffer', provider: 'Greenhouse', slug: 'buffer', vertical: 'marketing_media' },
  { company: 'Reddit', provider: 'Greenhouse', slug: 'reddit', vertical: 'marketing_media' },
  { company: 'Discord', provider: 'Greenhouse', slug: 'discord', vertical: 'marketing_media' },
  { company: 'NYTimes', provider: 'Greenhouse', slug: 'nytimes', vertical: 'marketing_media' },
  { company: 'Substack', provider: 'Ashby', slug: 'substack', vertical: 'marketing_media' },
  { company: 'Sprinklr', provider: 'SmartRecruiters', slug: 'Sprinklr', vertical: 'marketing_media' },
  { company: 'Semrush', provider: 'Recruitee', slug: 'semrush', vertical: 'marketing_media' },
  { company: 'Braze', provider: 'Greenhouse', slug: 'braze', vertical: 'marketing_media' },
  { company: 'Twitch', provider: 'Greenhouse', slug: 'twitch', vertical: 'marketing_media' },
  // Operations & Logistics (14)
  { company: 'Airbnb', provider: 'Greenhouse', slug: 'airbnb', vertical: 'operations_logistics' },
  { company: 'Booking.com', provider: 'Lever', slug: 'bookingcom', vertical: 'operations_logistics', leverRegion: 'eu' },
  { company: 'Flexport', provider: 'Greenhouse', slug: 'flexport', vertical: 'operations_logistics' },
  { company: 'Samsara', provider: 'Greenhouse', slug: 'samsara', vertical: 'operations_logistics' },
  { company: 'DoorDash', provider: 'Greenhouse', slug: 'doordash', vertical: 'operations_logistics' },
  { company: 'Instacart', provider: 'Greenhouse', slug: 'instacart', vertical: 'operations_logistics' },
  { company: 'Grab', provider: 'SmartRecruiters', slug: 'Grab', vertical: 'operations_logistics' },
  { company: 'Delivery Hero', provider: 'SmartRecruiters', slug: 'DeliveryHero', vertical: 'operations_logistics' },
  { company: 'Bolt', provider: 'Greenhouse', slug: 'bolt', vertical: 'operations_logistics' },
  { company: 'Bosch', provider: 'SmartRecruiters', slug: 'Bosch', vertical: 'operations_logistics' },
  { company: 'Adidas', provider: 'SmartRecruiters', slug: 'Adidas', vertical: 'operations_logistics' },
  { company: 'ShipBob', provider: 'Greenhouse', slug: 'shipbob', vertical: 'operations_logistics' },
  { company: 'Project44', provider: 'Greenhouse', slug: 'project44', vertical: 'operations_logistics' },
  { company: 'Zipline', provider: 'Greenhouse', slug: 'zipline', vertical: 'operations_logistics' },
  // Healthcare & BioTech (14)
  { company: 'Veeva', provider: 'SmartRecruiters', slug: 'Veeva', vertical: 'healthcare_biotech' },
  { company: 'Moderna', provider: 'SmartRecruiters', slug: 'Moderna', vertical: 'healthcare_biotech' },
  { company: 'Benchling', provider: 'Greenhouse', slug: 'benchling', vertical: 'healthcare_biotech' },
  { company: 'Tempus', provider: 'Greenhouse', slug: 'tempus', vertical: 'healthcare_biotech' },
  { company: 'Color Health', provider: 'Greenhouse', slug: 'color', vertical: 'healthcare_biotech' },
  { company: 'Flatiron Health', provider: 'Greenhouse', slug: 'flatironhealth', vertical: 'healthcare_biotech' },
  { company: 'Recursion', provider: 'Greenhouse', slug: 'recursionpharmaceuticals', vertical: 'healthcare_biotech' },
  { company: 'Oscar Health', provider: 'Greenhouse', slug: 'oscar', vertical: 'healthcare_biotech' },
  { company: 'Ro', provider: 'Greenhouse', slug: 'ro', vertical: 'healthcare_biotech' },
  { company: 'Headspace', provider: 'Greenhouse', slug: 'headspace', vertical: 'healthcare_biotech' },
  { company: 'Sword Health', provider: 'Lever', slug: 'swordhealth', vertical: 'healthcare_biotech' },
  { company: 'Kry', provider: 'Lever', slug: 'kry', vertical: 'healthcare_biotech', leverRegion: 'eu' },
  { company: 'Alan', provider: 'Ashby', slug: 'alan', vertical: 'healthcare_biotech' },
  { company: 'Doctolib', provider: 'SmartRecruiters', slug: 'Doctolib', vertical: 'healthcare_biotech' },
  // Climate & Energy (12)
  { company: 'Rivian', provider: 'Greenhouse', slug: 'rivian', vertical: 'climate_energy' },
  { company: 'Northvolt', provider: 'SmartRecruiters', slug: 'Northvolt', vertical: 'climate_energy' },
  { company: 'Form Energy', provider: 'Greenhouse', slug: 'formenergy', vertical: 'climate_energy' },
  { company: 'Climeworks', provider: 'SmartRecruiters', slug: 'Climeworks', vertical: 'climate_energy' },
  { company: 'Redwood Materials', provider: 'Greenhouse', slug: 'redwoodmaterials', vertical: 'climate_energy' },
  { company: 'Watershed', provider: 'Ashby', slug: 'watershed', vertical: 'climate_energy' },
  { company: 'Arcadia', provider: 'Greenhouse', slug: 'arcadia', vertical: 'climate_energy' },
  { company: 'Octopus Energy', provider: 'Lever', slug: 'octopusenergy', vertical: 'climate_energy', leverRegion: 'eu' },
  { company: 'Tibber', provider: 'Recruitee', slug: 'tibber', vertical: 'climate_energy' },
  { company: 'Sunrun', provider: 'Greenhouse', slug: 'sunrun', vertical: 'climate_energy' },
  { company: 'Commonwealth Fusion', provider: 'Greenhouse', slug: 'commonwealthfusion', vertical: 'climate_energy' },
  { company: 'Twelve', provider: 'Greenhouse', slug: 'twelve', vertical: 'climate_energy' },
  // Global Remote / Enterprise (14)
  { company: 'Remote', provider: 'Recruitee', slug: 'remote', vertical: 'global_remote' },
  { company: 'Deel', provider: 'Ashby', slug: 'deel', vertical: 'global_remote' },
  { company: 'Personio', provider: 'Recruitee', slug: 'personio', vertical: 'global_remote' },
  { company: 'Sage', provider: 'SmartRecruiters', slug: 'Sage', vertical: 'global_remote' },
  { company: 'Zapier', provider: 'Greenhouse', slug: 'zapier', vertical: 'global_remote' },
  { company: 'Automattic', provider: 'Greenhouse', slug: 'automattic', vertical: 'global_remote' },
  { company: 'Wikimedia', provider: 'Greenhouse', slug: 'wikimedia', vertical: 'global_remote' },
  { company: 'DuckDuckGo', provider: 'Lever', slug: 'duckduckgo', vertical: 'global_remote' },
  { company: 'Sourcegraph', provider: 'Greenhouse', slug: 'sourcegraph', vertical: 'global_remote' },
  { company: 'PostHog', provider: 'Ashby', slug: 'posthog', vertical: 'global_remote' },
  { company: 'Elastic', provider: 'Greenhouse', slug: 'elastic', vertical: 'global_remote' },
  { company: 'Canonical', provider: 'Greenhouse', slug: 'canonical', vertical: 'global_remote' },
  { company: 'Oyster', provider: 'Lever', slug: 'oyster', vertical: 'global_remote' },
  { company: 'PandaDoc', provider: 'Greenhouse', slug: 'pandadoc', vertical: 'global_remote' },
];

const PROVIDER_MAP: Readonly<Record<string, LiveAtsProvider>> = {
  greenhouse: 'Greenhouse',
  lever: 'Lever',
  ashby: 'Ashby',
  smartrecruiters: 'SmartRecruiters',
  recruitee: 'Recruitee',
};

const SLUG_RE = /^[a-zA-Z0-9._-]{1,80}$/;
const MAX_CUSTOM_BOARDS = 8;

export function parseCustomBoardsParam(raw: string | null): CustomBoardSpec[] {
  if (!raw || raw.trim().length === 0) return [];
  const seen = new Set<string>();
  const out: CustomBoardSpec[] = [];
  for (const part of raw.split(',')) {
    const [rawProvider = '', rawSlug = '', rawCompany = '', rawVertical = ''] = part.trim().split(':');
    const provider = PROVIDER_MAP[rawProvider.trim().toLowerCase()];
    const slug = rawSlug.trim();
    if (!provider || !SLUG_RE.test(slug)) continue;
    const key = `${provider}:${slug.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const vertical = (INDUSTRY_VERTICALS as readonly string[]).includes(rawVertical.trim())
      ? (rawVertical.trim() as NonAllVertical)
      : 'global_remote';
    out.push({ company: rawCompany.trim() || slug, provider, slug, vertical });
    if (out.length >= MAX_CUSTOM_BOARDS) break;
  }
  return out;
}

function roundRobinCatalog(limit: number): BoardSpec[] {
  const buckets = INDUSTRY_VERTICALS.map((v) => LIVE_BOARDS.filter((b) => b.vertical === v));
  const out: BoardSpec[] = [];
  let idx = 0;
  while (out.length < limit) {
    let added = false;
    for (const bucket of buckets) {
      const item = bucket[idx];
      if (item && out.length < limit) {
        out.push(item);
        added = true;
      }
    }
    if (!added) break;
    idx += 1;
  }
  return out;
}

export function selectBoardsForQuery(
  vertical: IndustryVertical,
  custom: readonly CustomBoardSpec[],
  batchSize = 18,
): BoardSpec[] {
  const seen = new Set<string>();
  const selected: BoardSpec[] = [];
  const pushUnique = (board: BoardSpec): void => {
    const key = `${board.provider}:${board.slug.toLowerCase()}`;
    if (!seen.has(key) && selected.length < batchSize) {
      seen.add(key);
      selected.push(board);
    }
  };
  for (const c of custom) pushUnique(c);
  const pool = vertical === 'all' ? roundRobinCatalog(batchSize) : LIVE_BOARDS.filter((b) => b.vertical === vertical);
  for (const board of pool) pushUnique(board);
  return selected;
}
