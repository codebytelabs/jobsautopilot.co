'use client';

import type { ReactElement } from 'react';

export type AuditCriterion = { passed: boolean; fix: string };

type Props = {
  score: number;
  maxScore: number;
  criteria: Record<string, AuditCriterion>;
  fixCards: string[];
};

export function LinkedInAuditScorecard({ score, maxScore, criteria, fixCards }: Props): ReactElement {
  return (
    <section>
      <h2>LinkedIn audit</h2>
      <p>
        Score {score} / {maxScore} (paste or PDF text only)
      </p>
      <ul>
        {Object.entries(criteria).map(([key, row]) => (
          <li key={key}>
            {key}: {row.passed ? 'pass' : 'fix'} {!row.passed && row.fix ? `— ${row.fix}` : ''}
          </li>
        ))}
      </ul>
      {fixCards.length > 0 ? (
        <div>
          <h3>Priority fixes</h3>
          <ol>
            {fixCards.map((fix) => (
              <li key={fix}>{fix}</li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}