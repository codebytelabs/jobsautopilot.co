-- =============================================================================
-- 0001_extensions.sql — Required PostgreSQL 16+ Extensions
-- =============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS vector;         -- pgvector (HNSW cosine similarity)
CREATE EXTENSION IF NOT EXISTS pg_trgm;        -- Trigram similarity for legal-entity visa resolution

DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_textsearch;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'pg_textsearch unavailable (%). Stage 2 uses tsvector.', SQLERRM;
END $$;

-- NOTE (Managed Postgres Fallback for pg_textsearch):
-- If provisioning on a managed host that does not yet allowlist timescale/pg_textsearch,
-- omit `CREATE EXTENSION pg_textsearch;` and activate the native tsvector GIN index
-- documented on `jobs.jd_tsv`; Stage 2 RRF transparently switches from BM25 `<@>`
-- to `ts_rank_cd(jd_tsv, websearch_to_tsquery('english', $q))`.
