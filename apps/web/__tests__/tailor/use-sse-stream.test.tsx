import { TAILOR_STAGES, tailorSse } from '@ja/core/tailoring';
import { describe, expect, it, vi } from 'vitest';
import {
  parseSseBuffer,
  parseSseEventBlock,
  useSseStream,
  type StreamReader,
} from '../../src/hooks/use-sse-stream';
import { renderHook, waitFor } from '@testing-library/react';

describe('useSseStream', () => {
  it('parses a single SSE data block', () => {
    const block = 'event: stage_1_jd_dissect\ndata: {"run_id":"r1","stage":"stage_1_jd_dissect"}';
    const frame = parseSseEventBlock(block);
    expect(frame?.event).toBe('stage_1_jd_dissect');
    expect(frame?.data.stage).toBe('stage_1_jd_dissect');
  });

  it('walks tailoring stages in canonical order from chunked stream', async () => {
    const payload = tailorSse('run-ja-021');
    const reader = chunkingReader(payload, 48);
    const { result } = renderHook(() => useSseStream(reader));
    await waitFor(() => expect(result.current.isComplete).toBe(true));
    expect(result.current.completedStages).toEqual([...TAILOR_STAGES]);
    expect(result.current.error).toBeNull();
  });

  it('buffers partial frames across reads', () => {
    const partial =
      'event: stage_2_truth_select\ndata: {"run_id":"r2","stage":"stage_2_truth_sel';
    const rest = 'ect"}\n\n';
    const first = parseSseBuffer(partial);
    expect(first.frames).toHaveLength(0);
    const merged = parseSseBuffer(first.remainder + rest);
    expect(merged.frames[0]?.data.stage).toBe('stage_2_truth_select');
  });
});

function chunkingReader(text: string, size: number): StreamReader {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return {
    read: vi.fn(async () => {
      if (offset >= bytes.length) return { done: true };
      const end = Math.min(offset + size, bytes.length);
      const value = bytes.subarray(offset, end);
      offset = end;
      return { value, done: false };
    }),
  };
}