import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { ProfilesStudio } from '../../../components/profiles/profiles-studio';
import { buildPageMetadata } from '../../../lib/seo/site-metadata';

export const metadata: Metadata = buildPageMetadata({
  title: 'Role Profiles & Base CV',
  description:
    'Manage your verified Base CV Fact Ledger and configure up to 5 target Role Loops across regions, salary floors, and CV archetypes.',
  path: '/profiles',
});

export default function ProfilesPage(): ReactElement {
  return <ProfilesStudio />;
}
