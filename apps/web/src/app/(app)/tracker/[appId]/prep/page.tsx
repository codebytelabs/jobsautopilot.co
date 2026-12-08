import type { ReactElement } from 'react';
import { InterviewPrepStudio } from '../../../../../components/career/interview-prep-studio';

type PrepPageProps = {
  params: Promise<{ appId: string }>;
};

export default async function PrepPage({ params }: PrepPageProps): Promise<ReactElement> {
  const { appId } = await params;
  return <InterviewPrepStudio appId={appId} />;
}
