-- =============================================================================
-- 0000_roles.sql — Least-Privilege Database Roles (Zero Superuser in App Runtime)
-- =============================================================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ja_app') THEN
        CREATE ROLE ja_app LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ja_worker') THEN
        CREATE ROLE ja_worker LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ja_auth_webhook') THEN
        CREATE ROLE ja_auth_webhook LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ja_analytics') THEN
        -- NOLOGIN read-only owner of org_cohort_aggregate_metrics & snapshot view
        CREATE ROLE ja_analytics NOLOGIN BYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;
END $$;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO ja_app, ja_worker, ja_auth_webhook, ja_analytics;
