-- =============================================================================
-- 0005_profile_loops.sql — Multi-Profile Role Loops for JobsAutopilot v2
-- =============================================================================

CREATE TABLE profile_loops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role_titles TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
    target_countries TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
    work_modes work_mode_type[] NOT NULL DEFAULT ARRAY['remote', 'hybrid']::work_mode_type[],
    min_salary_usd INTEGER NOT NULL DEFAULT 0,
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    stretch_mode TEXT NOT NULL DEFAULT 'smart_restitch',
    autopilot_mode TEXT NOT NULL DEFAULT 'full_autopilot',
    dream_threshold SMALLINT NOT NULL DEFAULT 92,
    daily_limit SMALLINT NOT NULL DEFAULT 10,
    visa_sponsorship_needed BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    highlighted_skills TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
    accent_angle TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_profile_loops_name CHECK (length(trim(name)) > 0),
    CONSTRAINT chk_profile_loops_stretch CHECK (stretch_mode IN ('strict', 'smart_restitch', 'stretch_pivot')),
    CONSTRAINT chk_profile_loops_mode CHECK (autopilot_mode IN ('full_autopilot', 'dream_review', 'copilot')),
    CONSTRAINT chk_profile_loops_threshold CHECK (dream_threshold BETWEEN 75 AND 99),
    CONSTRAINT chk_profile_loops_daily_limit CHECK (daily_limit BETWEEN 1 AND 30)
);

CREATE INDEX idx_profile_loops_user_active ON profile_loops (user_id, is_active);

ALTER TABLE profile_loops ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_loops FORCE ROW LEVEL SECURITY;

CREATE POLICY p_profile_loops_owner
    ON profile_loops
    TO ja_app, ja_worker
    USING (user_id = current_app_user_id())
    WITH CHECK (user_id = current_app_user_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON profile_loops TO ja_app, ja_worker;
