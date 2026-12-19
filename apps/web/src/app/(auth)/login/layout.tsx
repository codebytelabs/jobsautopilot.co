import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Sign In',
  description:
    'Sign in to sync your verified Base CV, Role Loops, exports, and application tracker across devices, or continue in Local Workspace.',
  path: '/login',
});

export default function LoginLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return <>{children}</>;
}
