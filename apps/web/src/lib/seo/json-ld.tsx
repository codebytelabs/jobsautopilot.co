import type { ReactElement } from 'react';
import {
  SITE_URL,
  buildFaqPageNode,
  buildSoftwareApplicationNode,
  type FaqEntry,
} from './site-metadata';

export interface BreadcrumbItem {
  readonly name: string;
  readonly path: string;
}

export function buildBreadcrumbJsonLd(
  items: readonly BreadcrumbItem[],
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

export function buildPricingJsonLd(): ReadonlyArray<Record<string, unknown>> {
  return [
    buildBreadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Pricing', path: '/pricing' },
    ]),
    buildSoftwareApplicationNode(),
  ];
}

export function buildComparisonJsonLd(input: {
  readonly path: string;
  readonly title: string;
  readonly faqs: readonly FaqEntry[];
}): ReadonlyArray<Record<string, unknown>> {
  return [
    buildBreadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: input.title, path: input.path },
    ]),
    buildFaqPageNode(input.faqs),
  ];
}

export function JsonLdScript({
  data,
}: {
  data: Record<string, unknown> | ReadonlyArray<Record<string, unknown>>;
}): ReactElement {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
