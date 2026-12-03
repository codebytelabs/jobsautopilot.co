import type { ReactElement } from 'react';

interface OrgPageProps {
  params: Promise<{ slug: string }>;
}

export default async function OrgOverviewPage({ params }: Readonly<OrgPageProps>): Promise<ReactElement> {
  const { slug } = await params;
  return (
    <main className="max-w-3xl space-y-4">
      <h2 className="text-lg font-medium text-ink">Cohort operations</h2>
      <p className="text-sm text-ink-secondary">
        Seat invites and cohort analytics for {slug} are aggregate-only. Individual résumés and truth nodes stay
        outside org admin access unless a member issues an active coach grant.
      </p>
      <ul className="list-disc ps-5 text-sm text-ink-secondary">
        <li>Metrics publish only when at least five redeemed seats exist in a cohort.</li>
        <li>Stage counts below five are suppressed to reduce differencing risk.</li>
      </ul>
    </main>
  );
}