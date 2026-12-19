import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/seo/site-metadata';

type SitemapFrequency = MetadataRoute.Sitemap[number]['changeFrequency'];

interface SitemapRouteSpec {
  readonly path: string;
  readonly changeFrequency: SitemapFrequency;
  readonly priority: number;
}

const SITEMAP_ROUTES: readonly SitemapRouteSpec[] = [
  { path: '/', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/pricing', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/compare/aiapply', changeFrequency: 'weekly', priority: 0.85 },
  { path: '/compare/jobright', changeFrequency: 'weekly', priority: 0.85 },
  { path: '/compare/kickresume', changeFrequency: 'weekly', priority: 0.85 },
  { path: '/investors', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/studio', changeFrequency: 'daily', priority: 0.8 },
  { path: '/jobs', changeFrequency: 'daily', priority: 0.8 },
  { path: '/profiles', changeFrequency: 'daily', priority: 0.75 },
  { path: '/billing', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/privacy', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/terms', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/login', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/signup', changeFrequency: 'monthly', priority: 0.4 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return SITEMAP_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
