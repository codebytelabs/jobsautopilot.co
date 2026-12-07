import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'JobsAutopilot',
    short_name: 'JobsAutopilot',
    description:
      'Global truth-first career OS — parallel Role Loops, Fact-Locked CV tailoring, and 3-Pane Spatial Studio.',
    start_url: '/',
    display: 'standalone',
    background_color: '#090C10',
    theme_color: '#090C10',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
