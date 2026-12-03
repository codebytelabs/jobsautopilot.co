import Link from 'next/link';
import { GradePill } from '@ja/ui';
import type { ReactElement } from 'react';

const DEMO: Record<
  string,
  { title: string; company: string; grade: 'A' | 'B' | 'D' | 'F'; score: number; lever: string }
> = {
  'job-sg-1': {
    title: 'Staff backend engineer',
    company: 'Northwind',
    grade: 'B',
    score: 84,
    lever: 'Confirm PostgreSQL in your Truth Ledger to raise this role.',
  },
  'job-sg-2': {
    title: 'Platform engineer',
    company: 'Contoso',
    grade: 'A',
    score: 91,
    lever: 'Add a verified Kubernetes production metric.',
  },
};

type PageProps = { params: Promise<{ jobId: string }> };

export default async function JobDetailPage(props: PageProps): Promise<ReactElement> {
  const { jobId } = await props.params;
  const job = DEMO[jobId];
  if (!job) {
    return (
      <section className="p-4">
        <h1 className="font-serif text-lg text-ink">Job not in local brief</h1>
        <Link href="/queue" className="mt-4 inline-block text-sm text-cobalt underline">
          Back to queue
        </Link>
      </section>
    );
  }
  return (
    <article className="space-y-4 p-4">
      <Link href="/queue" className="text-sm text-cobalt underline">
        Back to queue
      </Link>
      <p className="text-xs text-ink-tertiary">{job.company}</p>
      <h1 className="font-serif text-xl font-medium text-ink">{job.title}</h1>
      <GradePill grade={job.grade} score={job.score} />
      <p className="text-sm text-ink-secondary">{job.lever}</p>
      <p className="text-xs text-ink-tertiary">Ten-dimension rubric loads from your verified score record.</p>
    </article>
  );
}