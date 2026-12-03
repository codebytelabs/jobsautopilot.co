'use client';

import { TAILOR_STAGES, type TailorStage } from '@ja/core/tailoring';
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

export interface TailorSsePayload {
  run_id: string;
  stage: TailorStage;
}

export interface SseFrame {
  event: string;
  data: TailorSsePayload;
}

export interface StreamReader {
  read(): Promise<{ value?: Uint8Array; done: boolean }>;
}

export interface UseSseStreamState {
  completedStages: readonly TailorStage[];
  currentStage: TailorStage | null;
  isComplete: boolean;
  error: string | null;
}

export function parseSseEventBlock(block: string): SseFrame | null {
  const lines = block.trim().split('\n');
  let event = '';
  let dataLine = '';
  for (const line of lines) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    if (line.startsWith('data:')) dataLine = line.slice(5).trim();
  }
  if (!event || !dataLine) return null;
  const parsed = JSON.parse(dataLine) as TailorSsePayload;
  return { event, data: parsed };
}

export function parseSseBuffer(text: string): { frames: SseFrame[]; remainder: string } {
  const parts = text.split('\n\n');
  const remainder = parts.pop() ?? '';
  const frames = parts
    .map(parseSseEventBlock)
    .filter((frame): frame is SseFrame => frame !== null);
  return { frames, remainder };
}

export function useSseStream(reader: StreamReader | null): UseSseStreamState {
  const [completedStages, setCompletedStages] = useState<readonly TailorStage[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reader) return;
    const abort = new AbortController();
    void drainSseReader(reader, setCompletedStages, setError, abort.signal);
    return () => abort.abort();
  }, [reader]);

  const currentStage = completedStages.at(-1) ?? null;
  const isComplete = completedStages.includes('complete');
  return { completedStages, currentStage, isComplete, error };
}

async function drainSseReader(
  reader: StreamReader,
  setStages: Dispatch<SetStateAction<readonly TailorStage[]>>,
  setError: Dispatch<SetStateAction<string | null>>,
  signal: AbortSignal,
): Promise<void> {
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (!signal.aborted) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      const { frames, remainder } = parseSseBuffer(buffer);
      buffer = remainder;
      appendStages(frames, setStages);
    }
  } catch (err) {
    if (!signal.aborted) {
      setError(err instanceof Error ? err.message : 'Stream failed');
    }
  }
}

function appendStages(
  frames: readonly SseFrame[],
  setStages: Dispatch<SetStateAction<readonly TailorStage[]>>,
): void {
  for (const frame of frames) {
    const stage = frame.data.stage;
    if (!TAILOR_STAGES.includes(stage)) continue;
    setStages((prev) => (prev.includes(stage) ? prev : [...prev, stage]));
  }
}