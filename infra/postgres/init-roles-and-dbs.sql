-- =============================================================================
-- JobsAutopilot (jobsautopilot.co) — Docker Postgres Entrypoint Init Script
-- Idempotent bootstrap for `hatchet` DB and least-privilege `ja_*` roles.
-- Compatible with Drizzle migration `0000_roles.sql`.
-- =============================================================================

SELECT 'CREATE DATABASE hatchet'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'hatchet')\gexec

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ja_app') THEN
        CREATE ROLE ja_app LOGIN PASSWORD 'ja_app_dev_password'
            NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    ELSE
        ALTER ROLE ja_app WITH LOGIN PASSWORD 'ja_app_dev_password'
            NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ja_worker') THEN
        CREATE ROLE ja_worker LOGIN PASSWORD 'ja_worker_dev_password'
            NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ja_auth_webhook') THEN
        CREATE ROLE ja_auth_webhook LOGIN PASSWORD 'ja_auth_dev_password'
            NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ja_analytics') THEN
        CREATE ROLE ja_analytics NOLOGIN BYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;
END $$;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE jobsautopilot TO ja_app, ja_worker, ja_auth_webhook;
GRANT USAGE ON SCHEMA public TO ja_app, ja_worker, ja_auth_webhook, ja_analytics;
