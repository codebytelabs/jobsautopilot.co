import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/seo/site-metadata';

const ALLOWED_CRAWLERS: readonly string[] = [
  '*',
  'Googlebot',
  'Bingbot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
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
