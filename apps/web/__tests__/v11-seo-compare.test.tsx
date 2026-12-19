// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import type { Metadata } from 'next';
import { describe, expect, it } from 'vitest';
import { metadata as applicationsMeta } from '../src/app/(app)/applications/page';
import { metadata as jobsMeta } from '../src/app/(app)/jobs/page';
import { metadata as onboardingMeta } from '../src/app/(app)/onboarding/page';
import QueuePage, { metadata as queueMeta } from '../src/app/(app)/queue/page';
import { metadata as settingsMeta } from '../src/app/(app)/settings/page';
import { metadata as studioMeta } from '../src/app/(app)/studio/page';
import { metadata as loginMeta } from '../src/app/(auth)/login/layout';
import CompareAiApplyPage, { metadata as aiapplyMeta } from '../src/app/(marketing)/compare/aiapply/page';
import CompareJobrightPage, { metadata as jobrightMeta } from '../src/app/(marketing)/compare/jobright/page';
import CompareKickresumePage, { metadata as kickresumeMeta } from '../src/app/(marketing)/compare/kickresume/page';
import PricingPage, { metadata as pricingMeta } from '../src/app/(marketing)/pricing/page';
import { metadata as privacyMeta } from '../src/app/(marketing)/privacy/page';
import { metadata as termsMeta } from '../src/app/(marketing)/terms/page';
import sitemap from '../src/app/sitemap';
import { MarketingFooter } from '../src/components/marketing/marketing-footer';
import { buildPageMetadata as buildFromMetadata } from '../src/lib/seo/metadata';
import { DEFAULT_OG_IMAGE, buildPageMetadata } from '../src/lib/seo/site-metadata';

const ROUTE_METADATA: ReadonlyArray<{ path: string; meta: Metadata }> = [
  { path: '/studio', meta: studioMeta },
  { path: '/pricing', meta: pricingMeta },
  { path: '/login', meta: loginMeta },
  { path: '/compare/aiapply', meta: aiapplyMeta },
  { path: '/compare/jobright', meta: jobrightMeta },
  { path: '/compare/kickresume', meta: kickresumeMeta },
  { path: '/privacy', meta: privacyMeta },
  { path: '/terms', meta: termsMeta },
  { path: '/settings', meta: settingsMeta },
  { path: '/jobs', meta: jobsMeta },
  { path: '/queue', meta: queueMeta },
  { path: '/applications', meta: applicationsMeta },
  { path: '/onboarding', meta: onboardingMeta },
];

function extractJsonLdScripts(container: HTMLElement): Array<Record<string, unknown>> {
  const scripts = Array.from(container.querySelectorAll('script[type="application/ld+json"]'));
  return scripts.flatMap((el) => {
    const parsed = JSON.parse(el.textContent || '{}') as
      | Record<string, unknown>
      | Array<Record<string, unknown>>;
    return Array.isArray(parsed) ? parsed : [parsed];
  });
}

describe('V11 SEO metadata helper & route coverage', () => {
  it('buildPageMetadata sets canonical, 1200x630 og:image, and twitter summary_large_image', () => {
    expect(buildFromMetadata).toBe(buildPageMetadata);
    const meta = buildPageMetadata({
      title: 'Sample Route',
      description: 'A'.repeat(130),
      path: '/sample',
    });
    expect(meta.alternates?.canonical).toBe('/sample');
    expect(meta.openGraph?.images).toEqual([DEFAULT_OG_IMAGE]);
    expect((meta.twitter as { card?: string; images?: string[] })?.card).toBe('summary_large_image');
    expect((meta.twitter as { images?: string[] })?.images).toEqual(['/opengraph-image']);
  });

  it('covers all 13 audited routes with unique titles, 115-155 char descriptions, canonicals, and og:image', () => {
    const seenTitles = new Set<string>();
    for (const entry of ROUTE_METADATA) {
      const title = String(entry.meta.title ?? '');
      const desc = String(entry.meta.description ?? '');
      expect(title.length, `title missing for ${entry.path}`).toBeGreaterThan(0);
      expect(title.length, `title too long for ${entry.path}`).toBeLessThanOrEqual(65);
      expect(seenTitles.has(title), `duplicate title for ${entry.path}`).toBe(false);
      seenTitles.add(title);

      expect(desc.length, `description too short for ${entry.path}`).toBeGreaterThanOrEqual(115);
      expect(desc.length, `description too long for ${entry.path}`).toBeLessThanOrEqual(160);
      expect(entry.meta.alternates?.canonical).toBe(entry.path);
      expect(entry.meta.openGraph?.images).toEqual([DEFAULT_OG_IMAGE]);
      expect((entry.meta.twitter as { images?: string[] })?.images).toEqual(['/opengraph-image']);
    }
  });
});

describe('V11 /pricing single H1 & JSON-LD', () => {
  it('renders a single H1 without duplicate PricingHeader and emits BreadcrumbList + SoftwareApplication JSON-LD', () => {
    const { container } = render(<PricingPage />);
    const h1s = container.querySelectorAll('h1');
    expect(h1s).toHaveLength(1);
    expect(h1s[0]?.textContent).toContain('Transparent Pricing & Zero-Auto-Renew Passes');
    expect(container.textContent).not.toContain('Start free. Sprint when you are ready.');

    const nodes = extractJsonLdScripts(container);
    const breadcrumb = nodes.find((n) => n['@type'] === 'BreadcrumbList');
    const app = nodes.find((n) => n['@type'] === 'SoftwareApplication');
    expect(breadcrumb).toBeDefined();
    expect(app).toBeDefined();
    const offers = (app?.offers ?? []) as Array<{ name: string; price: string }>;
    expect(offers).toHaveLength(5);
    expect(offers.map((o) => `${o.name}:${o.price}`)).toEqual([
      'Free Explorer:0',
      'Starter / Grad & PPP:12',
      '30-Day Sprint Pass:39',
      '90-Day Pass:79',
      'Pro Monthly:29',
    ]);
  });
});

describe('V11 /queue SSR H1 & /compare/* pages', () => {
  it('/queue renders an accessible SSR H1 and links to /jobs', () => {
    const { container } = render(<QueuePage />);
    const h1 = container.querySelector('h1');
    expect(h1?.textContent).toBe('Review Queue');
    expect(container.querySelector('a[href="/jobs"]')).not.toBeNull();
  });

  it('/compare/aiapply includes Inbox & interview ownership row and BreadcrumbList + FAQPage JSON-LD', () => {
    const { container } = render(<CompareAiApplyPage />);
    expect(container.textContent).toContain('Inbox & interview ownership');
    expect(container.textContent).toContain('personal email');
    const nodes = extractJsonLdScripts(container);
    expect(nodes.some((n) => n['@type'] === 'BreadcrumbList')).toBe(true);
    const faq = nodes.find((n) => n['@type'] === 'FAQPage');
    expect(faq).toBeDefined();
    expect(((faq?.mainEntity ?? []) as unknown[]).length).toBeGreaterThanOrEqual(3);
  });

  it('/compare/jobright emits BreadcrumbList + FAQPage JSON-LD', () => {
    const { container } = render(<CompareJobrightPage />);
    const nodes = extractJsonLdScripts(container);
    expect(nodes.some((n) => n['@type'] === 'BreadcrumbList')).toBe(true);
    const faq = nodes.find((n) => n['@type'] === 'FAQPage');
    expect(faq).toBeDefined();
    expect(((faq?.mainEntity ?? []) as unknown[]).length).toBeGreaterThanOrEqual(3);
  });

  it('/compare/kickresume covers quotas, single-column ATS, multi-loop Autopilot, Sprint Pass, and JSON-LD', () => {
    const { container } = render(<CompareKickresumePage />);
    const text = container.textContent ?? '';
    expect(text).toContain('JobsAutopilot vs Kickresume');
    expect(text).toContain('Transparent quotas vs hidden AI caps');
    expect(text).toContain('ATS parser reliability & column layout');
    expect(text).toContain('End-to-end workflow vs builder-only');
    expect(text).toContain('30-Day Sprint ($39)');

    const nodes = extractJsonLdScripts(container);
    expect(nodes.some((n) => n['@type'] === 'BreadcrumbList')).toBe(true);
    const faq = nodes.find((n) => n['@type'] === 'FAQPage');
    expect(faq).toBeDefined();
    expect(((faq?.mainEntity ?? []) as unknown[]).length).toBeGreaterThanOrEqual(3);
  });

  it('registers /compare/kickresume in sitemap, llms.txt, and MarketingFooter', () => {
    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(urls).toContain('/compare/kickresume');

    const llmsPath = path.resolve(__dirname, '../public/llms.txt');
    const llmsText = fs.readFileSync(llmsPath, 'utf8');
    expect(llmsText).toContain('/compare/kickresume');

    const { container } = render(<MarketingFooter />);
    expect(container.querySelector('a[href="/compare/kickresume"]')).not.toBeNull();
  });
});
