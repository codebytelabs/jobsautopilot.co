import {
  buildTractionSnapshot,
  createEmptyTelemetryCounts,
  type BetaFeedbackEntry,
  type TelemetryEventRecord,
  type TractionSnapshot,
} from './funnel-store';
import { TelemetryEventNameSchema, type BetterThanOriginal } from './types';

interface QueryResultLike<T = Record<string, unknown>> {
  rows: T[];
}

interface PoolLike {
  query<T = Record<string, unknown>>(text: string, values?: unknown[]): Promise<QueryResultLike<T>>;
}

interface EventCountRow {
  event: string;
  cnt: number;
}

interface FeedbackAggRow {
  total_cnt: number;
  rating_sum: number;
  yes_cnt: number;
}

interface FeedbackRow {
  id: string;
  rating: number;
  better_than_original: string;
  role_category: string | null;
  market: string | null;
  note: string | null;
  created_at: Date | string;
}

const CREATE_TELEMETRY_SQL = `
  CREATE TABLE IF NOT EXISTS ja_telemetry_events (
    id TEXT PRIMARY KEY,
    event TEXT NOT NULL,
    meta JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_ja_telemetry_events_event_created
    ON ja_telemetry_events (event, created_at DESC);
`;

const CREATE_FEEDBACK_SQL = `
  CREATE TABLE IF NOT EXISTS ja_beta_feedback (
    id TEXT PRIMARY KEY,
    rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    better_than_original TEXT NOT NULL,
    role_category TEXT,
    market TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_ja_beta_feedback_created
    ON ja_beta_feedback (created_at DESC);
`;

const INIT_KEY = '__ja_v13_telemetry_pg_init__';

export function isPgTelemetryEnabled(): boolean {
  if (!process.env.DATABASE_URL?.trim()) return false;
  if (process.env.NODE_ENV === 'test') return false;
  if (process.env.VITEST) return false;
  return true;
}

async function resolvePool(): Promise<PoolLike | null> {
  if (!isPgTelemetryEnabled()) return null;
  try {
    const dbMod = await import('@ja/db');
    return dbMod.getPool() as unknown as PoolLike;
  } catch {
    return null;
  }
}

async function ensureTables(pool: PoolLike): Promise<boolean> {
  const g = globalThis as Record<string, unknown>;
  const existing = g[INIT_KEY] as Promise<boolean> | undefined;
  if (existing) return existing;

  const task = (async (): Promise<boolean> => {
    try {
      await pool.query(CREATE_TELEMETRY_SQL);
      await pool.query(CREATE_FEEDBACK_SQL);
      return true;
    } catch {
      delete g[INIT_KEY];
      return false;
    }
  })();

  g[INIT_KEY] = task;
  return task;
}

function toBetterThanOriginal(raw: string): BetterThanOriginal {
  if (raw === 'yes' || raw === 'close' || raw === 'not_yet') return raw;
  return 'close';
}

function mapFeedbackRow(row: FeedbackRow): BetaFeedbackEntry {
  const timestamp =
    row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at);
  return {
    id: row.id,
    rating: Number(row.rating),
    betterThanOriginal: toBetterThanOriginal(row.better_than_original),
    ...(row.role_category ? { roleCategory: row.role_category } : {}),
    ...(row.market ? { market: row.market } : {}),
    ...(row.note ? { note: row.note } : {}),
    timestamp,
  };
}

export async function persistTelemetryEvent(record: TelemetryEventRecord): Promise<boolean> {
  const pool = await resolvePool();
  if (!pool || !(await ensureTables(pool))) return false;
  try {
    await pool.query(
      `INSERT INTO ja_telemetry_events (id, event, meta, created_at)
       VALUES ($1, $2, $3::jsonb, $4::timestamptz)
       ON CONFLICT (id) DO NOTHING`,
      [record.id, record.event, record.meta ? JSON.stringify(record.meta) : null, record.timestamp],
    );
    return true;
  } catch {
    return false;
  }
}

export async function persistBetaFeedback(entry: BetaFeedbackEntry): Promise<boolean> {
  const pool = await resolvePool();
  if (!pool || !(await ensureTables(pool))) return false;
  try {
    await pool.query(
      `INSERT INTO ja_beta_feedback
         (id, rating, better_than_original, role_category, market, note, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz)
       ON CONFLICT (id) DO NOTHING`,
      [
        entry.id,
        entry.rating,
        entry.betterThanOriginal,
        entry.roleCategory ?? null,
        entry.market ?? null,
        entry.note ?? null,
        entry.timestamp,
      ],
    );
    return true;
  } catch {
    return false;
  }
}

function tallyEventCounts(rows: readonly EventCountRow[]): {
  counts: ReturnType<typeof createEmptyTelemetryCounts>;
  totalEvents: number;
} {
  const counts = createEmptyTelemetryCounts();
  let totalEvents = 0;
  for (const row of rows) {
    const parsed = TelemetryEventNameSchema.safeParse(row.event);
    if (!parsed.success) continue;
    const cnt = Number(row.cnt) || 0;
    counts[parsed.data] = cnt;
    totalEvents += cnt;
  }
  return { counts, totalEvents };
}

export async function loadPersistedTractionSnapshot(
  recentLimit = 15,
): Promise<TractionSnapshot | null> {
  const pool = await resolvePool();
  if (!pool || !(await ensureTables(pool))) return null;
  try {
    const [eventRows, aggRows, recentRows] = await Promise.all([
      pool.query<EventCountRow>(
        `SELECT event, COUNT(*)::int AS cnt FROM ja_telemetry_events GROUP BY event`,
      ),
      pool.query<FeedbackAggRow>(
        `SELECT COUNT(*)::int AS total_cnt,
                COALESCE(SUM(rating), 0)::float AS rating_sum,
                COUNT(*) FILTER (WHERE better_than_original = 'yes')::int AS yes_cnt
         FROM ja_beta_feedback`,
      ),
      pool.query<FeedbackRow>(
        `SELECT id, rating, better_than_original, role_category, market, note, created_at
         FROM ja_beta_feedback ORDER BY created_at DESC LIMIT $1`,
        [recentLimit],
      ),
    ]);
    const { counts, totalEvents } = tallyEventCounts(eventRows.rows);
    const agg = aggRows.rows[0];
    return buildTractionSnapshot({
      counts,
      feedbackCount: Number(agg?.total_cnt ?? 0),
      yesCount: Number(agg?.yes_cnt ?? 0),
      ratingSum: Number(agg?.rating_sum ?? 0),
      recentFeedback: recentRows.rows.map(mapFeedbackRow),
      bufferedEventCount: totalEvents,
    });
  } catch {
    return null;
  }
}
