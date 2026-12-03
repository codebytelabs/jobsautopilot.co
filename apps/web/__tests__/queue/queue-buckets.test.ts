import { describe, expect, it } from 'vitest';
import { partitionQueueJobs } from '../../src/components/queue/queue-buckets';

describe('queue buckets', () => {
  it('keeps A and B in main and D/F in skipped drawer', () => {
    const { main, skipped } = partitionQueueJobs([
      {
        id: 'a',
        title: 'A role',
        company: 'Co',
        grade: 'A',
        score: 90,
        lever: 'x',
      },
      {
        id: 'b',
        title: 'B role',
        company: 'Co',
        grade: 'B',
        score: 80,
        lever: 'x',
      },
      {
        id: 'd',
        title: 'D role',
        company: 'Co',
        grade: 'D',
        score: 50,
        lever: 'x',
        skipReason: 'Comp floor',
      },
      {
        id: 'f',
        title: 'F role',
        company: 'Co',
        grade: 'F',
        score: 40,
        lever: 'x',
        skipReason: 'Ghost',
      },
    ]);
    expect(main.map((job) => job.grade)).toEqual(['A', 'B']);
    expect(skipped.map((job) => job.grade)).toEqual(['D', 'F']);
    expect(skipped[0]?.skipReason).toBe('Comp floor');
  });
});