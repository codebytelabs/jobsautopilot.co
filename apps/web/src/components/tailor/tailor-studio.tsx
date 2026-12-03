'use client';

import { DiffStudio, type DiffBullet } from '../../../../../packages/ui/src/components/diff-studio';
import { ProvenanceInspector } from '../../../../../packages/ui/src/components/provenance-inspector';
import { tailorSse } from '@ja/core/tailoring';
import { useMemo, useState, type ReactElement } from 'react';
import { useSseStream, type StreamReader } from '../../hooks/use-sse-stream';
import { CountrySwitcher, type TailorCountryPack } from './country-switcher';
import { ExportBar } from './export-bar';
import { TailoringTheaterSse } from './tailoring-theater-sse';

const DEMO_BULLETS: readonly DiffBullet[] = [
  {
    id: 'b1',
    text: 'Led redesign of settlement APIs serving 2M daily transactions.',
    truthNodeIds: ['tn-014'],
    excerpt: 'Northwind Payments, 2021–2024',
  },
  {
    id: 'b2',
    text: 'Cut p95 checkout latency 38% with Postgres tuning and caching.',
    truthNodeIds: ['tn-029'],
    excerpt: 'Confirmed in Truth Ledger excerpt',
  },
];

export interface TailorStudioProps {
  docId: string;
  streamReader?: StreamReader | null | undefined;
  initialAtsScore?: number | undefined;
}

function mockReaderFromRun(runId: string): StreamReader {
  const bytes = new TextEncoder().encode(tailorSse(runId));
  let offset = 0;
  return {
    async read() {
      if (offset >= bytes.length) return { done: true };
      const slice = bytes.subarray(offset, Math.min(offset + 120, bytes.length));
      offset += slice.length;
      return { value: slice, done: false };
    },
  };
}

export function TailorStudio({
  docId,
  streamReader,
  initialAtsScore = 96.4,
}: TailorStudioProps): ReactElement {
  const reader = useMemo(
  () => streamReader ?? mockReaderFromRun(docId),
  [streamReader, docId],
  );
  const { completedStages, isComplete } = useSseStream(reader);
  const [country, setCountry] = useState<TailorCountryPack>('us');
  const [focus, setFocus] = useState<DiffBullet | null>(null);

  return (
    <div className="flex min-h-full flex-col bg-canvas text-ink">
      <header className="border-b border-border bg-surface px-4 py-4 md:px-6">
        <h1 className="font-serif text-2xl font-medium text-ink">Tailor studio</h1>
        <p className="mt-1 text-sm text-ink-secondary">Document {docId}</p>
      </header>
      <div className="grid flex-1 gap-6 p-4 md:grid-cols-[minmax(0,1fr)_minmax(260px,320px)] md:p-6">
        <div className="space-y-6">
          <TailoringTheaterSse completedStages={completedStages} />
          <CountrySwitcher value={country} onChange={setCountry} />
          <DiffStudio
            bullets={DEMO_BULLETS}
            focusedId={focus?.id ?? null}
            previewDir={country === 'gulf_mena' ? 'rtl' : 'ltr'}
            onFocusBullet={setFocus}
          />
        </div>
        <ProvenanceInspector
          truthNodeId={focus?.truthNodeIds[0] ?? null}
          excerpt={focus?.excerpt}
        />
      </div>
      <ExportBar atsParseScore={initialAtsScore} exportReady={isComplete} />
    </div>
  );
}