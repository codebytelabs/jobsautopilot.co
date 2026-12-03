import type { ApplicationStatus } from '@ja/core/types';
import { describe, expect, it } from 'vitest';
import {
  columnIdToStatus,
  nextColumnId,
  statusToColumnId,
  TRACKER_COLUMN_DEFS,
} from '../../src/components/tracker/kanban-board';

describe('tracker kanban columns', () => {
  it('defines six canonical pipeline columns', () => {
    expect(TRACKER_COLUMN_DEFS).toHaveLength(6);
    expect(TRACKER_COLUMN_DEFS.map((col) => col.label)).toEqual([
      'Approved / Ready',
      'Applied',
      'Screening',
      'Interview',
      'Offer',
      'Closed / Rejected / Ghosted',
    ]);
  });

  it('maps assessment into screening column', () => {
    expect(statusToColumnId('assessment')).toBe('screening');
  });

  it('moves across columns with nextColumnId', () => {
    expect(nextColumnId('approved_ready', 1)).toBe('applied');
    expect(nextColumnId('offer', 1)).toBe('closed');
    expect(nextColumnId('approved_ready', -1)).toBe('approved_ready');
  });

  it('resolves primary status for a column', () => {
    const status = columnIdToStatus('interview');
    const allowed: ApplicationStatus[] = ['interview'];
    expect(allowed).toContain(status);
  });
});