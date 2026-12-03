-- =============================================================================
-- 0002_core_tables.sql — Domain Enums, Utility Triggers & All 38 Production Tables
-- Primary Region: ap-southeast-1 | Encoding: UTF8 | Timezone: UTC
-- =============================================================================

-- 1. Domain Enums
CREATE TYPE truth_node_type AS ENUM (
    'employment', 'achievement', 'skill', 'education',
    'certification', 'project', 'language', 'award',
    'work_authorization', 'preference', 'contact'
);
CREATE TYPE truth_node_status AS ENUM ('extracted', 'confirmed', 'edited', 'rejected');
CREATE TYPE truth_node_source AS ENUM ('resume_upload', 'interview', 'manual_edit', 'gap_answer', 'linkedin_export');
CREATE TYPE work_mode_type AS ENUM ('remote', 'hybrid', 'onsite', 'any', 'unknown');
CREATE TYPE sponsor_confidence_type AS ENUM (
    'verified_sponsor', 'historical_sponsor', 'jd_mentioned',
    'explicitly_excluded', 'sanctioned_employer', 'unverified'
);
CREATE TYPE ghost_risk_level AS ENUM ('low', 'medium', 'high');
CREATE TYPE queue_item_status AS ENUM (
    'pending', 'skipped_auto', 'skipped_user', 'saved',
    'approved', 'tailoring', 'ready_to_apply', 'applied', 'expired'
);
CREATE TYPE apply_tier_type AS ENUM ('T0', 'T1', 'T2', 'T3');
CREATE TYPE application_status_type AS ENUM (
    'approved', 'applied', 'screening', 'assessment',
    'interview', 'offer', 'hired', 'declined',
    'rejected', 'ghosted', 'withdrawn'
);
CREATE TYPE plan_tier_type AS ENUM (
    'aim_free', 'sprint_30d', 'pass_90d', 'pro_monthly',
    'career_radar_mo', 'career_radar_yr', 'cohort_seat'
);

-- Utility trigger for updated_at maintenance
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- SECTION A: IDENTITY, TRUTH LEDGER, PREFERENCES & CONSENTS
-- =============================================================================

-- 1. users (synced with better-auth core identity)
CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email               CITEXT UNIQUE NOT NULL,
    email_verified      BOOLEAN NOT NULL DEFAULT FALSE,
    full_name           TEXT NOT NULL DEFAULT '',
    country_pack        TEXT NOT NULL DEFAULT 'sg_apac' CHECK (
        country_pack IN ('us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena')
    ),
    locale              TEXT NOT NULL DEFAULT 'en-GB',
    ui_density          TEXT NOT NULL DEFAULT 'calm' CHECK (ui_density IN ('calm', 'command')),
    inbound_email_token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(12), 'hex'),
    age_confirmed_18    BOOLEAN NOT NULL DEFAULT FALSE,
    data_retention_days INT NOT NULL DEFAULT 90 CHECK (data_retention_days BETWEEN 30 AND 730),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);
CREATE INDEX idx_users_active ON users (id) WHERE deleted_at IS NULL;
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 1b. sessions (Better-Auth core session store — managed by ja_auth_webhook)
CREATE TABLE sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token               TEXT UNIQUE NOT NULL,
    expires_at          TIMESTAMPTZ NOT NULL,
    ip_address          TEXT,
    user_agent          TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sessions_user ON sessions (user_id, expires_at DESC);
CREATE TRIGGER trg_sessions_updated BEFORE UPDATE ON sessions FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 1c. accounts (Better-Auth OAuth & credential linkage — managed by ja_auth_webhook)
CREATE TABLE accounts (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    account_id               TEXT NOT NULL,
    provider_id              TEXT NOT NULL,
    access_token             TEXT,
    refresh_token            TEXT,
    id_token                 TEXT,
    access_token_expires_at  TIMESTAMPTZ,
    refresh_token_expires_at TIMESTAMPTZ,
    scope                    TEXT,
    password                 TEXT,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (provider_id, account_id)
);
CREATE INDEX idx_accounts_user ON accounts (user_id);
CREATE TRIGGER trg_accounts_updated BEFORE UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 1d. verifications (Better-Auth magic-link & email verification tokens — managed by ja_auth_webhook)
CREATE TABLE verifications (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier          TEXT NOT NULL,
    value               TEXT NOT NULL,
    expires_at          TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_verifications_identifier ON verifications (identifier, expires_at DESC);
CREATE TRIGGER trg_verifications_updated BEFORE UPDATE ON verifications FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 1e. passkeys (Better-Auth WebAuthn / FIDO2 passkeys — managed by ja_auth_webhook)
CREATE TABLE passkeys (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                TEXT,
    public_key          TEXT NOT NULL,
    credential_id       TEXT UNIQUE NOT NULL,
    counter             BIGINT NOT NULL DEFAULT 0,
    device_type         TEXT NOT NULL,
    backed_up           BOOLEAN NOT NULL DEFAULT FALSE,
    transports          TEXT,
    aaguid              TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_passkeys_user ON passkeys (user_id);

-- 1f. extension_pair_codes (WXT MV3 PKCE S256 5-min pair codes + 14-day rotating refresh tokens)
CREATE TABLE extension_pair_codes (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pair_code_hash        CHAR(64) UNIQUE NOT NULL,
    code_challenge        TEXT NOT NULL,
    code_challenge_method TEXT NOT NULL DEFAULT 'S256' CHECK (code_challenge_method = 'S256'),
    device_label          TEXT NOT NULL DEFAULT '',
    refresh_token_hash    CHAR(64) UNIQUE,
    refresh_expires_at    TIMESTAMPTZ,
    expires_at            TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '5 minutes'),
    consumed_at           TIMESTAMPTZ,
    revoked_at            TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ext_pair_user ON extension_pair_codes (user_id, created_at DESC);
CREATE INDEX idx_ext_pair_active_refresh ON extension_pair_codes (refresh_token_hash)
    WHERE refresh_token_hash IS NOT NULL AND revoked_at IS NULL;

-- 2. profiles (JSON Resume interoperable snapshot + composite vector)
CREATE TABLE profiles (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    json_resume         JSONB NOT NULL DEFAULT '{}'::jsonb,
    source_cv_r2_key    TEXT,
    parse_tier_used     TEXT CHECK (parse_tier_used IN ('fast_pdfplumber', 'fast_unpdf', 'fast_mammoth', 'docling_ocr', 'manual_edit')),
    parse_version       TEXT NOT NULL DEFAULT 'v2.0',
    composite_embedding VECTOR(1536),
    profile_version     INT NOT NULL DEFAULT 1,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_profiles_embedding ON profiles USING hnsw (composite_embedding vector_cosine_ops);
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 3. truth_nodes (Master Truth Ledger — atomic user-confirmed facts)
CREATE TABLE truth_nodes (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    node_type           truth_node_type NOT NULL,
    parent_node_id      UUID REFERENCES truth_nodes(id) ON DELETE CASCADE,
    canonical_text      TEXT NOT NULL CHECK (length(trim(canonical_text)) > 0),
    structured_data     JSONB NOT NULL DEFAULT '{}'::jsonb,
    status              truth_node_status NOT NULL DEFAULT 'extracted',
    source              truth_node_source NOT NULL,
    extraction_conf     NUMERIC(4,3) CHECK (extraction_conf BETWEEN 0 AND 1),
    embedding           VECTOR(1536),
    confirmed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_truth_nodes_user_status_type ON truth_nodes (user_id, status, node_type);
CREATE INDEX idx_truth_nodes_parent ON truth_nodes (parent_node_id) WHERE parent_node_id IS NOT NULL;
CREATE INDEX idx_truth_nodes_embedding ON truth_nodes USING hnsw (embedding vector_cosine_ops);
CREATE TRIGGER trg_truth_nodes_updated BEFORE UPDATE ON truth_nodes FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 4. truth_evidence (Optional backing artifacts, URLs, credentials for truth_nodes)
CREATE TABLE truth_evidence (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    truth_node_id       UUID NOT NULL REFERENCES truth_nodes(id) ON DELETE CASCADE,
    evidence_kind       TEXT NOT NULL CHECK (evidence_kind IN ('resume_span', 'credential_url', 'certificate_pdf', 'github_repo', 'portfolio_url', 'interview_transcript')),
    evidence_ref        TEXT NOT NULL,
    sha256_digest       CHAR(64),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_truth_evidence_node ON truth_evidence (truth_node_id);

-- 5. user_preferences (Hard filter & scoring parameters)
CREATE TABLE user_preferences (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    target_roles        TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    target_countries    JSONB NOT NULL DEFAULT '[]'::jsonb,
    target_cities       TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    work_modes          work_mode_type[] NOT NULL DEFAULT ARRAY['remote', 'hybrid']::work_mode_type[],
    career_switch_ok    BOOLEAN NOT NULL DEFAULT FALSE,
    salary_floor_minor  BIGINT,
    salary_target_minor BIGINT,
    salary_currency     CHAR(3) DEFAULT 'SGD',
    salary_period       TEXT DEFAULT 'month' CHECK (salary_period IN ('year', 'month', 'hour')),
    notice_period_days  SMALLINT CHECK (notice_period_days BETWEEN 0 AND 365),
    avoid_companies     TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    avoid_industries    TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    required_languages  JSONB NOT NULL DEFAULT '[]'::jsonb,
    opt_in_protected    JSONB NOT NULL DEFAULT '{"photo":false,"dob":false,"nationality":false,"marital_status":false}'::jsonb,
    max_apps_per_day    SMALLINT NOT NULL DEFAULT 15 CHECK (max_apps_per_day BETWEEN 1 AND 30),
    max_apps_co_30d     SMALLINT NOT NULL DEFAULT 3 CHECK (max_apps_co_30d BETWEEN 1 AND 5),
    shortcuts_enabled   BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_user_prefs_updated BEFORE UPDATE ON user_preferences FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 6. consents (Versioned per-purpose ledger for EU AI Act, SG PDPC Jul 2026, India DPDP May 2027, Saudi PDPL)
CREATE TABLE consents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose             TEXT NOT NULL CHECK (
        purpose IN (
            'core_ai_scoring_and_tailoring',
            'cross_border_llm_processing',
            'inbound_email_tracking',
            'crowdsourced_ghost_telemetry',
            'coach_profile_access',
            'product_improvement_non_training',
            'protected_attribute_cv_inclusion'
        )
    ),
    granted             BOOLEAN NOT NULL,
    policy_version      TEXT NOT NULL,
    jurisdiction_pack   TEXT NOT NULL,
    ip_hash             CHAR(64),
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_consents_user_purpose_latest ON consents (user_id, purpose, recorded_at DESC);

-- =============================================================================
-- SECTION B: TAXONOMY, OFFICIAL VISA REGISTRIES, EMPLOYERS & JOBS
-- =============================================================================

-- 7. skills_taxonomy (O*NET v31.x CC-BY 4.0 + ESCO EU Open Data synonym graph)
CREATE TABLE skills_taxonomy (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    canonical_name      CITEXT UNIQUE NOT NULL,
    source_standard     TEXT NOT NULL CHECK (source_standard IN ('ESCO', 'ONET', 'CUSTOM')),
    external_uri        TEXT,
    category            TEXT NOT NULL,
    aliases             TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    embedding           VECTOR(1536),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_skills_aliases_gin ON skills_taxonomy USING gin (aliases);
CREATE INDEX idx_skills_embedding ON skills_taxonomy USING hnsw (embedding vector_cosine_ops);

-- 8. sponsor_registry (UK HO, US USCIS+DOL OFLC, NL IND KvK, CA ESDC CKAN, IE DETE, AU FOI + ABF Sanctioned)
CREATE TABLE sponsor_registry (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    country_code          CHAR(2) NOT NULL,
    registry_source       TEXT NOT NULL CHECK (
        registry_source IN (
            'UK_HOME_OFFICE', 'US_USCIS_H1B', 'US_DOL_OFLC_LCA',
            'NL_IND_KVK', 'CA_ESDC_LMIA', 'IE_DETE_PERMITS',
            'AU_HOME_AFFAIRS_FOI', 'AU_ABF_SANCTIONED', 'AU_S140GD_LIVE'
        )
    ),
    legal_name            TEXT NOT NULL,
    normalized_name       TEXT NOT NULL,
    external_reg_id       TEXT,
    city_or_region        TEXT,
    visa_routes           TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    noc_or_naics_codes    TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    approval_count_recent INT,
    denial_count_recent   INT,
    is_sanctioned         BOOLEAN NOT NULL DEFAULT FALSE,
    is_active             BOOLEAN NOT NULL DEFAULT TRUE,
    source_snapshot_date  DATE NOT NULL,
    last_synced_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE NULLS NOT DISTINCT (country_code, registry_source, legal_name, external_reg_id)
);
CREATE INDEX idx_sponsor_norm_trgm ON sponsor_registry USING gin (normalized_name gin_trgm_ops);
CREATE INDEX idx_sponsor_country_active ON sponsor_registry (country_code, is_active, is_sanctioned);
CREATE INDEX idx_sponsor_ext_reg ON sponsor_registry (country_code, external_reg_id) WHERE external_reg_id IS NOT NULL;

-- 9. tracked_employers (Curated Tier-1 ATS slug directory)
CREATE TABLE tracked_employers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_name          TEXT NOT NULL,
    normalized_name     TEXT NOT NULL,
    domain              CITEXT UNIQUE,
    hq_country_code     CHAR(2),
    ats_type            TEXT NOT NULL CHECK (
        ats_type IN (
            'greenhouse', 'lever_us', 'lever_eu', 'ashby',
            'smartrecruiters', 'personio', 'recruitee', 'workable',
            'workday_ext_only', 'external'
        )
    ),
    ats_slug            TEXT NOT NULL,
    etag                TEXT,
    last_modified_hdr   TEXT,
    consecutive_errors  SMALLINT NOT NULL DEFAULT 0,
    crawl_status        TEXT NOT NULL DEFAULT 'active' CHECK (crawl_status IN ('active', 'paused', 'opt_out', 'dead')),
    last_crawled_at     TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (ats_type, ats_slug)
);
CREATE INDEX idx_tracked_employers_norm_trgm ON tracked_employers USING gin (normalized_name gin_trgm_ops);
CREATE INDEX idx_tracked_employers_crawl ON tracked_employers (crawl_status, last_crawled_at NULLS FIRST);

-- 10. employer_aliases (Parent-subsidiary brand -> regional legal entity -> sponsor_registry bridge)
CREATE TABLE employer_aliases (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id         UUID NOT NULL REFERENCES tracked_employers(id) ON DELETE CASCADE,
    country_code        CHAR(2) NOT NULL,
    legal_alias         TEXT NOT NULL,
    normalized_alias    TEXT NOT NULL,
    external_reg_id     TEXT,
    sponsor_registry_id UUID REFERENCES sponsor_registry(id) ON DELETE SET NULL,
    match_method        TEXT NOT NULL CHECK (match_method IN ('exact_reg_id', 'seeded_top2500', 'trgm_verified', 'manual_verified')),
    match_confidence    NUMERIC(4,3) NOT NULL CHECK (match_confidence BETWEEN 0 AND 1),
    verified_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (employer_id, country_code, normalized_alias)
);
CREATE INDEX idx_employer_aliases_trgm ON employer_aliases USING gin (normalized_alias gin_trgm_ops);

-- 11. jobs (Canonical deduplicated job postings across all Tier-1 ATS & regional sources)
CREATE TABLE jobs (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    canonical_key         CHAR(64) NOT NULL,
    employer_id           UUID REFERENCES tracked_employers(id) ON DELETE SET NULL,
    source_type           TEXT NOT NULL,
    source_job_id         TEXT NOT NULL,
    alternate_sources     JSONB NOT NULL DEFAULT '[]'::jsonb,
    company_name          TEXT NOT NULL,
    title                 TEXT NOT NULL,
    country_code          CHAR(2),
    location_raw          TEXT,
    work_mode             work_mode_type NOT NULL DEFAULT 'unknown',
    apply_url             TEXT NOT NULL,
    apply_tier_hint       apply_tier_type NOT NULL DEFAULT 'T1',
    salary_min_minor      BIGINT,
    salary_max_minor      BIGINT,
    salary_currency       CHAR(3),
    salary_raw_text       TEXT,
    jd_raw_sanitized      TEXT NOT NULL,
    jd_sha256             CHAR(64) NOT NULL,
    jd_struct             JSONB,
    jd_embedding          VECTOR(1536),
    jd_tsv                TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('english', COALESCE(title, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(company_name, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(jd_raw_sanitized, '')), 'C')
    ) STORED,
    sponsor_confidence    sponsor_confidence_type NOT NULL DEFAULT 'unverified',
    sponsor_badge_detail  JSONB NOT NULL DEFAULT '{}'::jsonb,
    missed_polls_count    SMALLINT NOT NULL DEFAULT 0,
    published_at          TIMESTAMPTZ,
    expires_at            TIMESTAMPTZ,
    first_seen_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_active             BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (source_type, source_job_id)
);
CREATE INDEX idx_jobs_canonical_key ON jobs (canonical_key);
CREATE INDEX idx_jobs_active_country_pub ON jobs (is_active, country_code, published_at DESC NULLS LAST);
CREATE INDEX idx_jobs_jd_sha256 ON jobs (jd_sha256);
CREATE INDEX idx_jobs_embedding ON jobs USING hnsw (jd_embedding vector_cosine_ops);
DO $$
BEGIN
  CREATE INDEX idx_jobs_bm25 ON jobs USING bm25 (jd_raw_sanitized) WITH (text_config = 'english');
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'bm25 index skipped: %', SQLERRM;
END $$;
CREATE INDEX idx_jobs_tsv_gin ON jobs USING gin (jd_tsv);

-- 12. job_versions (Tracks reposts, salary edits, and description drift for Ghost Engine)
CREATE TABLE job_versions (
    job_id              UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    version_num         INT NOT NULL,
    jd_sha256           CHAR(64) NOT NULL,
    diff_summary        JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_repost           BOOLEAN NOT NULL DEFAULT FALSE,
    seen_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (job_id, version_num)
);

-- 13. ghost_signals (Per-job & anonymized employer reply telemetry for Ghost-Job Risk Engine)
CREATE TABLE ghost_signals (
    job_id                  UUID PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
    age_days                INT NOT NULL DEFAULT 0,
    repost_count            SMALLINT NOT NULL DEFAULT 0,
    missing_from_ats        BOOLEAN NOT NULL DEFAULT FALSE,
    evergreen_score         NUMERIC(4,3) NOT NULL DEFAULT 0.000,
    vague_jd_score          NUMERIC(4,3) NOT NULL DEFAULT 0.000,
    multi_city_clone_cnt    SMALLINT NOT NULL DEFAULT 0,
    has_disclosed_salary    BOOLEAN NOT NULL DEFAULT FALSE,
    employer_reply_rate     NUMERIC(4,3),
    employer_sample_n       INT NOT NULL DEFAULT 0,
    employer_distinct_users INT NOT NULL DEFAULT 0,
    ghost_probability       NUMERIC(4,3) NOT NULL CHECK (ghost_probability BETWEEN 0 AND 1),
    ghost_risk              ghost_risk_level NOT NULL,
    ghost_penalty_pts       SMALLINT NOT NULL CHECK (ghost_penalty_pts BETWEEN 0 AND 20),
    reasons                 JSONB NOT NULL DEFAULT '[]'::jsonb,
    computed_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- SECTION C: SCORING, DUAL-LOCK TAILORING & APPLICATIONS PIPELINE
-- =============================================================================

-- 14. job_scores (Aim Queue — deterministic 10-Dimension A-F rubric + Ghost Penalty)
CREATE TABLE job_scores (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id              UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    model_version       TEXT NOT NULL DEFAULT 'rubric_v2.0',
    hard_filter_passed  BOOLEAN NOT NULL,
    hard_filter_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
    raw_rubric_score    NUMERIC(5,2) NOT NULL CHECK (raw_rubric_score BETWEEN 0 AND 100),
    ghost_penalty_pts   SMALLINT NOT NULL DEFAULT 0 CHECK (ghost_penalty_pts BETWEEN 0 AND 20),
    total_score         NUMERIC(5,2) NOT NULL CHECK (total_score BETWEEN 0 AND 100),
    grade               CHAR(1) NOT NULL CHECK (grade IN ('A', 'B', 'C', 'D', 'F')),
    components          JSONB NOT NULL,
    top_reasons         JSONB NOT NULL,
    top_gaps            JSONB NOT NULL,
    biggest_lever       TEXT NOT NULL,
    ghost_risk          ghost_risk_level NOT NULL,
    queue_status        queue_item_status NOT NULL DEFAULT 'pending',
    scored_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, job_id, model_version)
);
CREATE INDEX idx_job_scores_aim_queue ON job_scores (user_id, queue_status, total_score DESC);
CREATE TRIGGER trg_job_scores_updated BEFORE UPDATE ON job_scores FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 15. tailored_documents (Versioned multi-country resumes, cover notes & outreach drafts)
CREATE TABLE tailored_documents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id              UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    kind                TEXT NOT NULL CHECK (kind IN ('resume', 'cover_note', 'referral_dm')),
    country_pack        TEXT NOT NULL CHECK (
        country_pack IN ('us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena')
    ),
    pack_version        TEXT NOT NULL,
    rendercv_yaml       TEXT,
    structured_content  JSONB NOT NULL,
    pdf_r2_key          TEXT,
    docx_r2_key         TEXT,
    page_count          SMALLINT,
    last_page_fill_pct  NUMERIC(5,2),
    ats_parse_score     NUMERIC(5,2) CHECK (ats_parse_score IS NULL OR ats_parse_score BETWEEN 0 AND 100),
    country_lint_passed BOOLEAN NOT NULL DEFAULT FALSE,
    verifier_report     JSONB NOT NULL DEFAULT '{}'::jsonb,
    diff_summary        JSONB NOT NULL DEFAULT '{}'::jsonb,
    gap_questions       JSONB NOT NULL DEFAULT '[]'::jsonb,
    needs_reverify      BOOLEAN NOT NULL DEFAULT FALSE,
    export_verified     BOOLEAN NOT NULL DEFAULT FALSE,
    locked              BOOLEAN NOT NULL DEFAULT FALSE,
    version_num         INT NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_tailored_docs_user_job ON tailored_documents (user_id, job_id, created_at DESC);
CREATE TRIGGER trg_tailored_docs_updated BEFORE UPDATE ON tailored_documents FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 16. resume_claims (Per-bullet cryptographic provenance binding -> truth_nodes)
CREATE TABLE resume_claims (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    document_id         UUID NOT NULL REFERENCES tailored_documents(id) ON DELETE CASCADE,
    section_key         TEXT NOT NULL,
    claim_index         INT NOT NULL,
    claim_text          TEXT NOT NULL,
    truth_node_ids      UUID[] NOT NULL CHECK (cardinality(truth_node_ids) >= 1),
    addresses_jd_reqs   TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    det_verified        BOOLEAN NOT NULL DEFAULT FALSE,
    llm_verified        BOOLEAN NOT NULL DEFAULT FALSE,
    verified            BOOLEAN GENERATED ALWAYS AS (det_verified AND llm_verified) STORED,
    verifier_notes      TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (document_id, section_key, claim_index)
);
CREATE INDEX idx_resume_claims_doc ON resume_claims (document_id);

-- 17. applications (Post-apply CRM state machine + screening Q&A snapshot + interview dossier)
CREATE TABLE applications (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id                UUID NOT NULL REFERENCES jobs(id) ON DELETE RESTRICT,
    document_id           UUID REFERENCES tailored_documents(id) ON DELETE SET NULL,
    tier                  apply_tier_type NOT NULL,
    adapter_id            TEXT,
    status                application_status_type NOT NULL DEFAULT 'approved',
    submitted_at          TIMESTAMPTZ,
    screening_qa_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
    interview_dossier_md  TEXT,
    offer_comp_json       JSONB,
    follow_up_due_at      TIMESTAMPTZ,
    last_status_change_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, job_id)
);
CREATE INDEX idx_applications_user_status ON applications (user_id, status, last_status_change_at DESC);

-- 18. application_events (Immutable audit log + inbound email state transitions)
CREATE TABLE application_events (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    application_id      UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    event_type          TEXT NOT NULL,
    source              TEXT NOT NULL CHECK (source IN ('web_ui', 'extension_mv3', 'cf_email_worker', 'system_cron')),
    payload             JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_app_events_app_time ON application_events (application_id, occurred_at DESC);

-- 18b. inbound_emails (Zero-CASA dedupe & SPF/DKIM hygiene metadata; ZERO unrelated mail stored)
CREATE TABLE inbound_emails (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    application_id      UUID REFERENCES applications(id) ON DELETE SET NULL,
    message_id          TEXT NOT NULL,
    from_domain         TEXT NOT NULL,
    subject_redacted    TEXT NOT NULL DEFAULT '',
    classified_intent   TEXT NOT NULL CHECK (
        classified_intent IN ('confirmation', 'screening', 'assessment', 'interview', 'offer', 'rejection')
    ),
    confidence          NUMERIC(4,3) NOT NULL CHECK (confidence BETWEEN 0 AND 1),
    spf_pass            BOOLEAN NOT NULL DEFAULT FALSE,
    dkim_pass           BOOLEAN NOT NULL DEFAULT FALSE,
    received_at         TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, message_id)
);
CREATE INDEX idx_inbound_emails_user ON inbound_emails (user_id, received_at DESC);

-- Auxiliary table: relay_sessions (15-min single-use PKCE Mobile-to-Desktop Apply Relay)
CREATE TABLE relay_sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_challenge_hash CHAR(64) UNIQUE NOT NULL,
    job_ids             UUID[] NOT NULL,
    expires_at          TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '15 minutes'),
    consumed_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_relay_sessions_expiry ON relay_sessions (expires_at) WHERE consumed_at IS NULL;

-- =============================================================================
-- SECTION D: BILLING, ENTITLEMENTS & B2B2C COHORT ARCHITECTURE
-- =============================================================================

-- 19. entitlements (Single source of truth for active plan & transparent remaining quotas)
CREATE TABLE entitlements (
    user_id               UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    plan                  plan_tier_type NOT NULL DEFAULT 'aim_free',
    auto_renew            BOOLEAN NOT NULL DEFAULT FALSE,
    valid_from            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    valid_to              TIMESTAMPTZ,
    quotas                JSONB NOT NULL DEFAULT '{"tailored_cvs":3,"screening_drafts":10,"dossiers":1}'::jsonb,
    used                  JSONB NOT NULL DEFAULT '{"tailored_cvs":0,"screening_drafts":0,"dossiers":0}'::jsonb,
    stripe_customer_id    TEXT UNIQUE,
    razorpay_customer_id  TEXT UNIQUE,
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_entitlements_updated BEFORE UPDATE ON entitlements FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 20. purchases (Idempotent payment & refund ledger across Stripe / PayNow / Razorpay)
CREATE TABLE purchases (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES users(id) ON DELETE SET NULL,
    provider            TEXT NOT NULL CHECK (provider IN ('stripe', 'stripe_paynow', 'razorpay_upi', 'invoice_b2b')),
    provider_event_id   TEXT UNIQUE NOT NULL,
    provider_payment_id TEXT NOT NULL,
    plan                plan_tier_type NOT NULL,
    amount_minor        INT NOT NULL CHECK (amount_minor >= 0),
    currency            CHAR(3) NOT NULL,
    status              TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'refunded', 'disputed', 'failed')),
    refund_reason       TEXT,
    refunded_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_purchases_user ON purchases (user_id, created_at DESC);

-- 21. orgs (B2B2C Universities, Bootcamps, Outplacement Firms, Layoff Sponsors)
CREATE TABLE orgs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT NOT NULL,
    slug                CITEXT UNIQUE NOT NULL,
    org_type            TEXT NOT NULL CHECK (org_type IN ('university', 'bootcamp', 'outplacement', 'employer_layoff', 'community')),
    country_pack        TEXT NOT NULL DEFAULT 'sg_apac' CHECK (
        country_pack IN ('us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena')
    ),
    billing_email       CITEXT NOT NULL,
    dpa_signed_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. org_cohorts
CREATE TABLE org_cohorts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id              UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
    name                TEXT NOT NULL,
    seat_cap            INT NOT NULL CHECK (seat_cap > 0),
    pass_duration_days  INT NOT NULL DEFAULT 90,
    starts_at           TIMESTAMPTZ NOT NULL,
    ends_at             TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. org_members (Org admins & career coaches)
CREATE TABLE org_members (
    org_id              UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role                TEXT NOT NULL CHECK (role IN ('org_admin', 'career_coach', 'billing_viewer')),
    invited_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    accepted_at         TIMESTAMPTZ,
    PRIMARY KEY (org_id, user_id)
);

-- 24. org_seats (Invite redemption + consent-gated coach linkage)
CREATE TABLE org_seats (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cohort_id           UUID NOT NULL REFERENCES org_cohorts(id) ON DELETE CASCADE,
    invite_token_hash   CHAR(64) UNIQUE NOT NULL,
    invited_email       CITEXT,
    redeemed_user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_coach_id   UUID REFERENCES users(id) ON DELETE SET NULL,
    status              TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'redeemed', 'revoked', 'expired')),
    redeemed_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_org_seats_cohort ON org_seats (cohort_id, status);
CREATE INDEX idx_org_seats_user ON org_seats (redeemed_user_id) WHERE redeemed_user_id IS NOT NULL;

-- 24b. coach_access_grants (Explicit, time-bounded 14-day candidate consent for Career Coach read mode)
CREATE TABLE coach_access_grants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    coach_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    org_id              UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
    scope               TEXT NOT NULL DEFAULT 'profile_and_truth_read' CHECK (
        scope IN ('profile_and_truth_read', 'specific_document_read')
    ),
    document_id         UUID REFERENCES tailored_documents(id) ON DELETE CASCADE,
    granted_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at          TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
    revoked_at          TIMESTAMPTZ,
    CHECK (candidate_id <> coach_id)
);
CREATE INDEX idx_coach_grants_active ON coach_access_grants (candidate_id, coach_id, expires_at)
    WHERE revoked_at IS NULL;

-- 24c. org_cohort_metrics_snapshots (Anti-differencing daily/weekly rounded cohort metrics)
CREATE TABLE org_cohort_metrics_snapshots (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id                    UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
    cohort_id                 UUID NOT NULL REFERENCES org_cohorts(id) ON DELETE CASCADE,
    snapshot_window           TEXT NOT NULL CHECK (snapshot_window IN ('daily', 'weekly')),
    active_candidates_rounded INT NOT NULL CHECK (active_candidates_rounded >= 5),
    applications_rounded      INT NOT NULL DEFAULT 0,
    interviews_rounded        INT NOT NULL DEFAULT 0,
    offers_rounded            INT NOT NULL DEFAULT 0,
    interview_conversion_pct  INT,
    raw_member_count_internal INT NOT NULL,
    published_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cohort_snapshots_latest ON org_cohort_metrics_snapshots (org_id, cohort_id, published_at DESC);

-- =============================================================================
-- SECTION E: EXTENSION TELEMETRY, LLM COST LEDGER & SECURITY AUDIT LOG
-- =============================================================================

-- 25. extension_field_cache (Learned ARIA/CSS selectors for Tier-2 custom forms; ZERO PII)
CREATE TABLE extension_field_cache (
    domain_pattern      TEXT NOT NULL,
    selector_hash       CHAR(64) NOT NULL,
    field_semantic_key  TEXT NOT NULL,
    locator_spec        JSONB NOT NULL,
    is_sensitive        BOOLEAN NOT NULL DEFAULT FALSE,
    distinct_users      INT NOT NULL DEFAULT 1,
    success_count       INT NOT NULL DEFAULT 1,
    failure_count       INT NOT NULL DEFAULT 0,
    promoted_global     BOOLEAN GENERATED ALWAYS AS (
        is_sensitive = FALSE
        AND distinct_users >= 5
        AND success_count >= 5
        AND (success_count::NUMERIC / GREATEST(success_count + failure_count, 1)) >= 0.90
    ) STORED,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (domain_pattern, selector_hash)
);

-- 26. adapter_runs (Rolling 200-run DOM drift health & auto-disable telemetry; ZERO field values)
CREATE TABLE adapter_runs (
    id                  BIGSERIAL PRIMARY KEY,
    adapter_id          TEXT NOT NULL,
    adapter_version     TEXT NOT NULL,
    ats_domain          TEXT NOT NULL,
    tier                apply_tier_type NOT NULL,
    success             BOOLEAN NOT NULL,
    failure_reason      TEXT,
    fields_total        SMALLINT,
    fields_filled       SMALLINT,
    honeypots_skipped   SMALLINT NOT NULL DEFAULT 0,
    pdf_attached        BOOLEAN NOT NULL DEFAULT FALSE,
    duration_ms         INT,
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_adapter_runs_health ON adapter_runs (adapter_id, recorded_at DESC);

-- 26b. remote_config_releases (Ed25519-signed versioned extension selector & kill-switch releases)
CREATE TABLE remote_config_releases (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_version      INT UNIQUE NOT NULL,
    payload_json        JSONB NOT NULL,
    payload_sha256      CHAR(64) NOT NULL,
    ed25519_sig_b64     TEXT NOT NULL,
    signing_key_id      TEXT NOT NULL,
    published_by        UUID REFERENCES users(id) ON DELETE SET NULL,
    reason              TEXT NOT NULL,
    is_active           BOOLEAN NOT NULL DEFAULT FALSE,
    published_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX idx_remote_config_single_active ON remote_config_releases (is_active)
    WHERE is_active = TRUE;

-- 27. llm_calls (Cost circuit-breaker & Langfuse reconciliation ledger; ZERO raw resume/JD text)
CREATE TABLE llm_calls (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             UUID REFERENCES users(id) ON DELETE SET NULL,
    purpose             TEXT NOT NULL,
    provider            TEXT NOT NULL,
    model_id            TEXT NOT NULL,
    prompt_version      TEXT NOT NULL,
    tokens_in           INT NOT NULL DEFAULT 0,
    tokens_cached_in    INT NOT NULL DEFAULT 0,
    tokens_out          INT NOT NULL DEFAULT 0,
    cost_usd            NUMERIC(10,6) NOT NULL DEFAULT 0,
    latency_ms          INT NOT NULL,
    request_sha256      CHAR(64) NOT NULL,
    langfuse_trace_id   TEXT,
    status              TEXT NOT NULL CHECK (status IN ('ok', 'schema_repair', 'rate_limited', 'error')),
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_llm_calls_user_day ON llm_calls (user_id, recorded_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX idx_llm_calls_purpose_day ON llm_calls (purpose, recorded_at DESC);

-- 28. audit_log (Security, privacy purge receipts, admin kill-switch & support access trail)
CREATE TABLE audit_log (
    id                  BIGSERIAL PRIMARY KEY,
    actor_user_id       UUID,
    actor_role          TEXT NOT NULL CHECK (actor_role IN ('candidate', 'coach', 'org_admin', 'support', 'system', 'admin')),
    action              TEXT NOT NULL,
    entity_type         TEXT NOT NULL,
    entity_id           TEXT NOT NULL,
    metadata            JSONB NOT NULL DEFAULT '{}'::jsonb,
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_log_entity ON audit_log (entity_type, entity_id, recorded_at DESC);
