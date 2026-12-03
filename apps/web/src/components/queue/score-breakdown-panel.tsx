import type { ReactElement } from 'react';

const DIMENSIONS = [
  'Role fit',
  'Skill overlap',
  'Compensation band',
  'Work authorization',
  'Location mode',
  'Employer signal',
  'JD clarity',
  'Growth path',
  'Interview odds',
  'Application effort',
] as const;

export function ScoreBreakdownPanel(props: { open: boolean; score: number }): ReactElement | null {
  if (!props.open) return null;
  return (
    <aside
      aria-label="Ten-dimension rubric"
      className="mt-4 rounded-md border border-border bg-surface-subtle p-3"
    >
      <h3 className="font-serif text-sm font-medium text-ink">Score rubric</h3>
      <p className="mt-1 text-xs text-ink-secondary">Composite {props.score} from verified signals only.</p>
      <ul className="mt-2 space-y-1 text-xs text-ink-secondary">
        {DIMENSIONS.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </aside>
  );
}