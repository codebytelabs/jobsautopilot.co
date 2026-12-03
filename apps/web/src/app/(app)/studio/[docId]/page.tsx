import type { ReactElement } from 'react';
import { TailorStudio } from '../../../../components/tailor/tailor-studio';

type StudioDocPageProps = {
  params: Promise<{ docId: string }>;
};

export default async function StudioDocPage({ params }: StudioDocPageProps): Promise<ReactElement> {
  const { docId } = await params;
  return <TailorStudio docId={docId} />;
}