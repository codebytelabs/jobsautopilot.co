import type { ReactElement } from 'react';

interface CoachPageProps {
  params: Promise<{ slug: string }>;
}

export default async function OrgCoachPage({ params }: Readonly<CoachPageProps>): Promise<ReactElement> {
  const { slug } = await params;
  return (
    <main className="max-w-3xl space-y-4">
      <h2 className="text-lg font-medium text-ink">Coach review access</h2>
      <p className="text-sm text-ink-secondary">
        Coaches affiliated with {slug} may read a member CV only while a candidate-held grant is active, unrevoked, and
        not past its expiry.
      </p>
      <p className="text-sm text-ink-secondary">
        Attempts without a valid grant receive HTTP 403. Grants are time-bounded and revocable by the member.
      </p>
    </main>
  );
}