'use client';

import { useState, type ReactElement } from 'react';
import {
  LinkedInAuditScorecard,
  type AuditCriterion,
} from '../../../../components/career/linkedin-audit-scorecard';

const DEMO: Record<string, AuditCriterion> = {
  headline_present: { passed: true, fix: '' },
};

export default function LinkedInAuditPage(): ReactElement {
  const [text, setText] = useState('');
  const [result, setResult] = useState<{
    score: number;
    maxScore: number;
    criteria: Record<string, AuditCriterion>;
    fixCards: string[];
  } | null>(null);

  return (
    <main>
      <h1>LinkedIn audit</h1>
      <p>Paste exported profile text or PDF extract. No live LinkedIn calls.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} />
      <button type="button" onClick={() => setResult(runLocalAudit(text))}>
        Score profile
      </button>
      {result ? (
        <LinkedInAuditScorecard
          score={result.score}
          maxScore={result.maxScore}
          criteria={result.criteria}
          fixCards={result.fixCards}
        />
      ) : (
        <LinkedInAuditScorecard score={0} maxScore={14} criteria={DEMO} fixCards={[]} />
      )}
    </main>
  );
}

function runLocalAudit(text: string) {
  const hasHeadline = /headline/i.test(text);
  const criteria: Record<string, AuditCriterion> = {
    headline_present: { passed: hasHeadline, fix: 'Add a headline.' },
    quantified_bullet: {
      passed: /\d+%|\d+k/i.test(text),
      fix: 'Add quantified bullets.',
    },
  };
  const score = Object.values(criteria).filter((c) => c.passed).length;
  const fixCards = Object.values(criteria)
    .filter((c) => !c.passed)
    .map((c) => c.fix);
  return { score, maxScore: 14, criteria, fixCards };
}