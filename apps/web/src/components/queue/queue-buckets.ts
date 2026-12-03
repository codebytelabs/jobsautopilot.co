import type { QueueJob } from './aim-queue';

export function isMainQueueGrade(grade: QueueJob['grade']): boolean {
  return grade === 'A' || grade === 'B';
}

export function isSkippedDrawerGrade(grade: QueueJob['grade']): boolean {
  return grade === 'D' || grade === 'F';
}

export function partitionQueueJobs(jobs: readonly QueueJob[]): {
  main: QueueJob[];
  skipped: QueueJob[];
} {
  const main: QueueJob[] = [];
  const skipped: QueueJob[] = [];
  for (const job of jobs) {
    if (isMainQueueGrade(job.grade)) main.push(job);
    else if (isSkippedDrawerGrade(job.grade)) skipped.push(job);
  }
  return { main, skipped };
}