import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/seo/site-metadata';

const ALLOWED_CRAWLERS: readonly string[] = [
  '*',
  'Googlebot',
  'Bingbot',
  'GPTBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Applebot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ALLOWED_CRAWLERS.map((userAgent) => ({
      userAgent,
      allow: '/',
      disallow: ['/api/', '/admin/'],
    })),
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
