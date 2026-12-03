import type { Application, ApplicationStatus } from '@ja/core/types';

export type TrackerRow = Application & { title: string; company: string };

const SAMPLE_TS = '2025-12-01T00:00:00.000Z';
const USER_ID = '00000000-0000-4000-8000-000000000001';

export function baseApp(
  id: string,
  status: ApplicationStatus,
  title: string,
  company: string,
  adapter: string | null,
): TrackerRow {
  return {
    id,
    user_id: USER_ID,
    job_id: 'b1000000-0000-4000-8000-000000000001',
    document_id: null,
    tier: 'T2',
    adapter_id: adapter,
    status,
    submitted_at: status === 'approved' ? null : SAMPLE_TS,
    screening_qa_snapshot: [],
    interview_dossier_md: null,
    offer_comp_json: null,
    follow_up_due_at: null,
    last_status_change_at: SAMPLE_TS,
    created_at: SAMPLE_TS,
    title,
    company,
  } as TrackerRow;
}

const seedApplications: TrackerRow[] = [
  baseApp('a1000000-0000-4000-8000-000000000001', 'approved', 'Staff Engineer', 'Northwind', 'greenhouse'),
  baseApp('a1000000-0000-4000-8000-000000000002', 'applied', 'Platform Engineer', 'Helios Labs', 'lever'),
  baseApp('a1000000-0000-4000-8000-000000000003', 'screening', 'SRE', 'Continuum', 'ashby'),
  baseApp('a1000000-0000-4000-8000-000000000004', 'interview', 'Backend Lead', 'Orbital', 'workday'),
  baseApp('a1000000-0000-4000-8000-000000000005', 'offer', 'Principal IC', 'Summit AI', 'greenhouse'),
  baseApp('a1000000-0000-4000-8000-000000000006', 'rejected', 'Data Engineer', 'Lattice', 'lever'),
];

const store: TrackerRow[] = seedApplications.map((row) => ({ ...row }));

export function listTrackerApplications(): readonly TrackerRow[] {
  return store;
}

export function getApplicationById(id: string): TrackerRow | null {
  return store.find((row) => row.id === id) ?? null;
}

export function appendApplication(row: TrackerRow): void {
  store.push(row);
}

export function patchApplicationStatus(id: string, status: ApplicationStatus): TrackerRow | null {
  const index = store.findIndex((row) => row.id === id);
  const existing = store[index];
  if (index < 0 || !existing) return null;
  const next: TrackerRow = { ...existing, status, last_status_change_at: new Date().toISOString() };
  store[index] = next;
  return next;
}

export function toPublicApplication(row: TrackerRow): {
  id: string;
  job_id: string;
  status: ApplicationStatus;
  title: string;
  company: string;
  adapter_id: string | null;
  last_status_change_at: string;
} {
  return {
    id: row.id,
    job_id: row.job_id,
    status: row.status,
    title: row.title,
    company: row.company,
    adapter_id: row.adapter_id,
    last_status_change_at: row.last_status_change_at,
  };
}
