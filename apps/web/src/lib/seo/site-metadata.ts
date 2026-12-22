import type { Metadata } from 'next';

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const SITE_URL: string =
  rawSiteUrl && rawSiteUrl.length > 0
    ? rawSiteUrl.replace(/\/+$/, '')
    : 'https://jobsautopilot.co';

export const DEFAULT_SITE_TITLE =
  'JobsAutopilot — Fact-Locked AI CV Studio & Global Job Autopilot';

export const DEFAULT_SITE_DESCRIPTION =
  'Upload your CV once, spin up parallel Role Loops, tailor strictly from verified career facts, and export ATS-ready PDF, DOCX, LaTeX, and YAML.';

export const DEFAULT_OG_IMAGE = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'JobsAutopilot — Fact-Locked AI CV Studio & Global Job Autopilot',
} as const;

export interface PageMetadataInput {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly noIndex?: boolean;
}

export interface FaqEntry {
  readonly question: string;
  readonly answer: string;
}

export function truncateMetaDescription(raw: string, maxLength = 155): string {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const budget = Math.max(1, maxLength - 1);
  const sliced = normalized.slice(0, budget);
  const lastSpace = sliced.lastIndexOf(' ');
  const cutoff = lastSpace >= Math.floor(budget * 0.6) ? lastSpace : budget;
  return `${sliced.slice(0, cutoff).trimEnd()}…`;
}

export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const description = truncateMetaDescription(input.description, 155);
  return {
    title: input.title,
    description,
    alternates: { canonical: input.path },
    openGraph: {
      title: input.title,
      description,
      url: input.path,
      siteName: 'JobsAutopilot',
      type: 'website',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: input.title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
    ...(input.noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

function buildOrganizationNode(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'JobsAutopilot',
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    parentOrganization: {
      '@type': 'Organization',
      name: 'Codebyte Labs',
      url: 'https://codebytelabs.com',
    },
  };
}

function buildSoftwareOffers(): ReadonlyArray<Record<string, unknown>> {
  return [
    { '@type': 'Offer', name: 'Free Explorer', price: '0', priceCurrency: 'USD', description: '3 shared PDF/DOCX downloads (pilot allowance — Print/preview/copy free), 2 Role Profiles, 7-day 1-loop trial.' },
    { '@type': 'Offer', name: 'Starter / Grad & PPP', price: '12', priceCurrency: 'USD', description: '50 exports/month, 3 Role Profiles, 2 parallel loops, 1-click cancel.' },
    { '@type': 'Offer', name: '30-Day Sprint Pass', price: '39', priceCurrency: 'USD', description: '120 exports, 5 Role Profiles, 5 parallel loops, one-time zero auto-renew.' },
    { '@type': 'Offer', name: '90-Day Pass', price: '79', priceCurrency: 'USD', description: '360 exports, 5 Role Profiles, 5 parallel loops, one-time zero auto-renew.' },
    { '@type': 'Offer', name: 'Pro Monthly', price: '29', priceCurrency: 'USD', description: '150 exports/month, 5 Role Profiles, 5 parallel loops, 1-click cancel.' },
  ];
}

export function buildSoftwareApplicationNode(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'JobsAutopilot',
    url: SITE_URL,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description: truncateMetaDescription(DEFAULT_SITE_DESCRIPTION, 155),
    publisher: {
      '@type': 'Organization',
      name: 'Codebyte Labs',
      url: 'https://codebytelabs.com',
    },
    offers: buildSoftwareOffers(),
  };
}

export function buildFaqPageNode(faqs: readonly FaqEntry[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildHomeJsonLd(
  faqs: readonly FaqEntry[],
): ReadonlyArray<Record<string, unknown>> {
  return [
    buildOrganizationNode(),
    buildSoftwareApplicationNode(),
    buildFaqPageNode(faqs),
  ];
}
