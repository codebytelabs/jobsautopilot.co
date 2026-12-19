import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { JobsPortalView } from '../../../components/jobs-portal/jobs-portal-view';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Jobs Portal & Match Feed',
  description:
    'Browse global opportunities ranked against your verified Role Loops, review match scores, and stage tailored application packets.',
  path: '/jobs',
});

export default function JobsPortalPage(): ReactElement {
  return <JobsPortalView />;
}
