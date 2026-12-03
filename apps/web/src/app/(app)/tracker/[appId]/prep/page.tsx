'use client';

import { useParams } from 'next/navigation';
import { useState, type ReactElement } from 'react';
import { DossierViewer } from '../../../../../components/career/dossier-viewer';

const SEED = {
  markdown: '# Interview prep dossier\n\n## Behavioral\n- Led payments [`tn-100`]',
  truthNodeIds: ['tn-100'],
};

export default function PrepPage(): ReactElement {
  const params = useParams<{ appId: string }>();
  const [markdown, setMarkdown] = useState(SEED.markdown);
  const [ids, setIds] = useState(SEED.truthNodeIds);
  const appId = params?.appId ?? 'unknown';

  return (
    <main>
      <h1>Prep — {appId}</h1>
      <button type="button" onClick={() => void refreshDossier(appId, setMarkdown, setIds)}>
        Generate dossier
      </button>
      <DossierViewer markdown={markdown} truthNodeIds={ids} voiceMockEnabled={false} />
    </main>
  );
}

async function refreshDossier(
  appId: string,
  setMd: (v: string) => void,
  setIds: (v: string[]) => void,
): Promise<void> {
  const res = await fetch(`/api/v1/applications/${appId}/dossier`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      confirmed_truth_node_ids: ['tn-100'],
      questions: [
        {
          question: 'Behavioral',
          answers: [{ text: 'Led payments', truth_node_ids: ['tn-100'] }],
        },
      ],
    }),
  });
  if (!res.ok) return;
  const data = (await res.json()) as { markdown?: string; truth_node_ids?: string[] };
  setMd(data.markdown ?? SEED.markdown);
  setIds(data.truth_node_ids ?? SEED.truthNodeIds);
}