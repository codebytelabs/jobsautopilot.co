-- =============================================================================
-- 0006_entitlement_usage.sql — Starter Tier, Trial/Download Quotas & Usage Ledger
-- =============================================================================

-- Must run outside an explicit transaction block with statements referencing the new value
ALTER TYPE plan_tier_type ADD VALUE IF NOT EXISTS 'starter_monthly';

ALTER TABLE entitlements
    ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS downloads_used INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS downloads_limit INTEGER NOT NULL DEFAULT 3,
    ADD COLUMN IF NOT EXISTS role_profiles_limit INTEGER NOT NULL DEFAULT 2,
    ADD COLUMN IF NOT EXISTS active_loops_limit INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS ai_normalize_used INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS ai_polish_used INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS entitlement_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    anon_key TEXT,
    event_kind TEXT NOT NULL CONSTRAINT chk_entitlement_usage_event_kind CHECK (
        event_kind IN (
            'cv_download',
            'cover_download',
            'source_export',
            'loop_activate',
            'cv_normalize',
            'cv_bullet_polish'
        )
    ),
    artifact_sha256 TEXT,
    loop_id TEXT,
    format TEXT,
    cost_micros INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_entitlement_usage_user_created
    ON entitlement_usage (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_entitlement_usage_dedup
    ON entitlement_usage (user_id, event_kind, artifact_sha256, created_at DESC);

ALTER TABLE entitlement_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE entitlement_usage FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_entitlement_usage_owner ON entitlement_usage;
CREATE POLICY p_entitlement_usage_owner
    ON entitlement_usage
    TO ja_app, ja_worker
    USING (user_id = current_app_user_id())
    WITH CHECK (user_id = current_app_user_id() OR user_id IS NULL);

GRANT SELECT, INSERT ON entitlement_usage TO ja_app, ja_worker;
