import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Create Account',
  description:
    'Create a free JobsAutopilot workspace with 3 watermark-free CV exports, 2 Role Profiles, and a 7-day trial Autopilot loop.',
  path: '/signup',
});

export default function SignupLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return <>{children}</>;
}
