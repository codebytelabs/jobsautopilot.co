import type { ReactElement } from 'react';

interface CohortPageProps {
  params: Promise<{ slug: string; id: string }>;
}

export default async function CohortAnalyticsPage({ params }: Readonly<CohortPageProps>): Promise<ReactElement> {
  const { slug, id } = await params;
  return (
    <main className="max-w-3xl space-y-4">
      <h2 className="text-lg font-medium text-ink">Cohort analytics</h2>
      <p className="text-sm text-ink-secondary">
        Cohort {id} under {slug}. Totals only; no member-level CV export from this view.
      </p>
      <p className="rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm text-ink-secondary">
        When active candidates are fewer than five, all metric cells return null in the API response.
      </p>
    </main>
  );
}