'use client';

import type { ApplicationStatus } from '@ja/core/types';
import { useCallback, useState, type ReactElement } from 'react';
import { ApplicationCard, type TrackerApplication } from './application-card';
import { InboundAliasSetup } from './inbound-alias-setup';

export const TRACKER_COLUMN_DEFS = [
  { id: 'approved_ready', label: 'Approved / Ready', statuses: ['approved'] as const },
  { id: 'applied', label: 'Applied', statuses: ['applied'] as const },
  { id: 'screening', label: 'Screening', statuses: ['screening', 'assessment'] as const },
  { id: 'interview', label: 'Interview', statuses: ['interview'] as const },
  { id: 'offer', label: 'Offer', statuses: ['offer'] as const },
  {
    id: 'closed',
    label: 'Closed / Rejected / Ghosted',
    statuses: ['rejected', 'declined', 'ghosted', 'withdrawn', 'hired'] as const,
  },
] as const;

export type TrackerColumnId = (typeof TRACKER_COLUMN_DEFS)[number]['id'];

const COLUMN_ORDER: readonly TrackerColumnId[] = TRACKER_COLUMN_DEFS.map((col) => col.id);

export function statusToColumnId(status: ApplicationStatus): TrackerColumnId {
  const match = TRACKER_COLUMN_DEFS.find((col) =>
    (col.statuses as readonly ApplicationStatus[]).includes(status),
  );
  return match?.id ?? 'applied';
}

export function nextColumnId(current: TrackerColumnId, direction: -1 | 1): TrackerColumnId {
  const index = COLUMN_ORDER.indexOf(current);
  const next = Math.min(COLUMN_ORDER.length - 1, Math.max(0, index + direction));
  return COLUMN_ORDER[next] ?? current;
}

export function columnIdToStatus(columnId: TrackerColumnId): ApplicationStatus {
  const col = TRACKER_COLUMN_DEFS.find((item) => item.id === columnId);
  return col?.statuses[0] ?? 'applied';
}

const DEMO_APPS: TrackerApplication[] = [
  { id: 'a1000000-0000-4000-8000-000000000001', title: 'Staff Engineer', company: 'Northwind', status: 'approved', adapter_id: 'greenhouse' },
  { id: 'a1000000-0000-4000-8000-000000000002', title: 'Platform Engineer', company: 'Helios Labs', status: 'applied', adapter_id: 'lever' },
  { id: 'a1000000-0000-4000-8000-000000000003', title: 'SRE', company: 'Continuum', status: 'screening', adapter_id: 'ashby' },
  { id: 'a1000000-0000-4000-8000-000000000004', title: 'Backend Lead', company: 'Orbital', status: 'interview', adapter_id: 'workday' },
  { id: 'a1000000-0000-4000-8000-000000000005', title: 'Principal IC', company: 'Summit AI', status: 'offer', adapter_id: 'greenhouse' },
  { id: 'a1000000-0000-4000-8000-000000000006', title: 'Data Engineer', company: 'Lattice', status: 'rejected', adapter_id: 'lever' },
];

export function KanbanBoard(props: {
  initialApps?: readonly TrackerApplication[];
  uidToken?: string;
  onMove?: (appId: string, status: ApplicationStatus) => Promise<void>;
}): ReactElement {
  const [apps, setApps] = useState(() => [...(props.initialApps ?? DEMO_APPS)]);
  const [aliasOpen, setAliasOpen] = useState(false);
  const uidToken = props.uidToken ?? '0123456789abcdef01234567';

  const move = useCallback(
    async (appId: string, direction: -1 | 1) => {
      const app = apps.find((item) => item.id === appId);
      if (!app) return;
      const columnId = statusToColumnId(app.status);
      const targetColumn = nextColumnId(columnId, direction);
      const status = columnIdToStatus(targetColumn);
      const persist = props.onMove ?? defaultPersistMove;
      await persist(appId, status);
      setApps((current) =>
        current.map((item) => (item.id === appId ? { ...item, status } : item)),
      );
    },
    [apps, props],
  );

  return (
    <section className="space-y-6">
      <KanbanHeader onOpenAlias={() => setAliasOpen(true)} />
      <div className="grid gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {TRACKER_COLUMN_DEFS.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            apps={apps.filter((app) => statusToColumnId(app.status) === column.id)}
            onMove={move}
          />
        ))}
      </div>
      <InboundAliasSetup open={aliasOpen} uidToken={uidToken} onClose={() => setAliasOpen(false)} />
    </section>
  );
}

function KanbanHeader({ onOpenAlias }: { onOpenAlias: () => void }): ReactElement {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
      <div>
        <h1 className="font-serif text-2xl font-medium text-ink">Application tracker</h1>
        <p className="mt-1 max-w-prose text-sm text-ink-secondary">
          Six-stage pipeline synced from your Zero-CASA inbox alias when employers reply.
        </p>
      </div>
      <button
        type="button"
        className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
        onClick={onOpenAlias}
      >
        Set up inbound alias
      </button>
    </header>
  );
}

async function defaultPersistMove(appId: string, status: ApplicationStatus): Promise<void> {
  await fetch(`/api/v1/applications/${appId}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status }),
  });
}

function KanbanColumn(props: {
  column: (typeof TRACKER_COLUMN_DEFS)[number];
  apps: TrackerApplication[];
  onMove: (appId: string, direction: -1 | 1) => void;
}): ReactElement {
  return (
    <section
      aria-label={props.column.label}
      className="flex min-h-48 flex-col rounded-lg border border-border bg-surface-subtle p-3"
    >
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-secondary">
        {props.column.label}
      </h2>
      <ul className="flex flex-1 flex-col gap-3">
        {props.apps.map((app) => (
          <li key={app.id}>
            <ApplicationCard app={app} onMove={props.onMove} />
          </li>
        ))}
      </ul>
    </section>
  );
}