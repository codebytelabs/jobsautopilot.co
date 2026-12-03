'use client';

import type { ReactElement } from 'react';

type Props = {
  markdown: string;
  truthNodeIds: string[];
  voiceMockEnabled?: boolean;
};

export function DossierViewer({
  markdown,
  truthNodeIds,
  voiceMockEnabled = false,
}: Props): ReactElement {
  return (
    <article>
      <h2>Interview dossier</h2>
      {!voiceMockEnabled ? (
        <p role="status">Voice mock practice arrives in Phase 2 (LiveKit). Flag off.</p>
      ) : null}
      <p>Cited truth nodes: {truthNodeIds.join(', ') || 'none'}</p>
      <pre>{markdown}</pre>
    </article>
  );
}