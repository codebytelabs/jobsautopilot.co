import type { ReactElement } from 'react';
import { BdiRun } from '../primitives/bdi-run';
import { cn } from '../utils/cn';

export interface ProvenanceInspectorProps {
  truthNodeId: string | null;
  excerpt?: string | undefined;
  className?: string | undefined;
}

export function ProvenanceInspector({
  truthNodeId,
  excerpt,
  className,
}: ProvenanceInspectorProps): ReactElement {
  return (
    <aside
      aria-label="Provenance inspector"
      className={cn(
        'rounded-lg border border-border bg-surface p-4 text-sm text-ink-secondary',
        className,
      )}
    >
      <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-tertiary">
        Source fact
      </h2>
      {truthNodeId ? (
        <p className="mt-2 text-ink">
          <span className="text-ink-secondary">truth_node_id: </span>
          <BdiRun className="text-signal-emerald">{truthNodeId}</BdiRun>
        </p>
      ) : (
        <p className="mt-2">Focus a tailored bullet to inspect its verified source.</p>
      )}
      {excerpt ? (
        <blockquote className="mt-3 border-s-2 border-border ps-3 text-xs leading-relaxed">
          {excerpt}
        </blockquote>
      ) : null}
    </aside>
  );
}