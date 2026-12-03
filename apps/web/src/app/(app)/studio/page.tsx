import { TAILOR_STAGES } from '@ja/core/tailoring';
import type { ReactElement } from 'react';

export default function StudioPage(): ReactElement {
  return (
    <section>
      <h1>Tailor</h1>
      <ol>
        {TAILOR_STAGES.map((stage) => (
          <li key={stage}>{stage}</li>
        ))}
      </ol>
      <p>Export stays blocked until every claim cites a confirmed fact.</p>
    </section>
  );
}
