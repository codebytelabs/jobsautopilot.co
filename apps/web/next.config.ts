import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@ja/core', '@ja/ui', '@ja/country-packs'],
  outputFileTracingRoot: path.join(__dirname, '../../'),
  outputFileTracingIncludes: {
    '/api/public/export-docx': ['../../packages/country-packs/templates/docx/*.json'],
    '/api/public/export-pdf': ['../../packages/country-packs/templates/docx/*.json'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async redirects(): Promise<
    Array<{ source: string; destination: string; permanent: boolean }>
  > {
    return [
      { source: '/tools', destination: '/', permanent: false },
      { source: '/tools/:path*', destination: '/', permanent: false },
    ];
  },
  async headers(): Promise<
    Array<{ source: string; headers: Array<{ key: string; value: string }> }>
  > {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
