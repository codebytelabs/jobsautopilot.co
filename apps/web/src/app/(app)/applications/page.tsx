import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { AppliedView } from '../../../components/applied/applied-view';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Applied Applications Tracker',
  description:
    'Track submitted applications across Role Loops, inspect tailored CV snapshots, screening answers, and interview readiness in one place.',
  path: '/applications',
  noIndex: true,
});

export default function ApplicationsPage(): ReactElement {
  return <AppliedView />;
}
