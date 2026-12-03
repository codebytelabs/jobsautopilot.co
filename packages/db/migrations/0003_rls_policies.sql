-- =============================================================================
-- 0003_rls_policies.sql — FORCE ROW LEVEL SECURITY, Auth/Webhook RPCs & Cohort Analytics
-- =============================================================================

CREATE OR REPLACE FUNCTION current_app_user_id() RETURNS UUID
LANGUAGE sql STABLE AS $$
    SELECT NULLIF(current_setting('app.user_id', true), '')::UUID;
$$;

-- Enable & Force RLS across ALL user-owned, auth, coach-grant, billing, LLM, inbound-email, org & audit tables
ALTER TABLE users                         ENABLE ROW LEVEL SECURITY; ALTER TABLE users                         FORCE ROW LEVEL SECURITY;
ALTER TABLE sessions                      ENABLE ROW LEVEL SECURITY; ALTER TABLE sessions                      FORCE ROW LEVEL SECURITY;
ALTER TABLE accounts                      ENABLE ROW LEVEL SECURITY; ALTER TABLE accounts                      FORCE ROW LEVEL SECURITY;
ALTER TABLE passkeys                      ENABLE ROW LEVEL SECURITY; ALTER TABLE passkeys                      FORCE ROW LEVEL SECURITY;
ALTER TABLE extension_pair_codes          ENABLE ROW LEVEL SECURITY; ALTER TABLE extension_pair_codes          FORCE ROW LEVEL SECURITY;
ALTER TABLE profiles                      ENABLE ROW LEVEL SECURITY; ALTER TABLE profiles                      FORCE ROW LEVEL SECURITY;
ALTER TABLE truth_nodes                   ENABLE ROW LEVEL SECURITY; ALTER TABLE truth_nodes                   FORCE ROW LEVEL SECURITY;
ALTER TABLE truth_evidence                ENABLE ROW LEVEL SECURITY; ALTER TABLE truth_evidence                FORCE ROW LEVEL SECURITY;
ALTER TABLE user_preferences              ENABLE ROW LEVEL SECURITY; ALTER TABLE user_preferences              FORCE ROW LEVEL SECURITY;
ALTER TABLE consents                      ENABLE ROW LEVEL SECURITY; ALTER TABLE consents                      FORCE ROW LEVEL SECURITY;
ALTER TABLE job_scores                    ENABLE ROW LEVEL SECURITY; ALTER TABLE job_scores                    FORCE ROW LEVEL SECURITY;
ALTER TABLE tailored_documents            ENABLE ROW LEVEL SECURITY; ALTER TABLE tailored_documents            FORCE ROW LEVEL SECURITY;
ALTER TABLE resume_claims                 ENABLE ROW LEVEL SECURITY; ALTER TABLE resume_claims                 FORCE ROW LEVEL SECURITY;
ALTER TABLE applications                  ENABLE ROW LEVEL SECURITY; ALTER TABLE applications                  FORCE ROW LEVEL SECURITY;
ALTER TABLE application_events            ENABLE ROW LEVEL SECURITY; ALTER TABLE application_events            FORCE ROW LEVEL SECURITY;
ALTER TABLE inbound_emails                ENABLE ROW LEVEL SECURITY; ALTER TABLE inbound_emails                FORCE ROW LEVEL SECURITY;
ALTER TABLE relay_sessions                ENABLE ROW LEVEL SECURITY; ALTER TABLE relay_sessions                FORCE ROW LEVEL SECURITY;
ALTER TABLE entitlements                  ENABLE ROW LEVEL SECURITY; ALTER TABLE entitlements                  FORCE ROW LEVEL SECURITY;
ALTER TABLE purchases                     ENABLE ROW LEVEL SECURITY; ALTER TABLE purchases                     FORCE ROW LEVEL SECURITY;
ALTER TABLE coach_access_grants           ENABLE ROW LEVEL SECURITY; ALTER TABLE coach_access_grants           FORCE ROW LEVEL SECURITY;
ALTER TABLE orgs                          ENABLE ROW LEVEL SECURITY; ALTER TABLE orgs                          FORCE ROW LEVEL SECURITY;
ALTER TABLE org_cohorts                   ENABLE ROW LEVEL SECURITY; ALTER TABLE org_cohorts                   FORCE ROW LEVEL SECURITY;
ALTER TABLE org_members                   ENABLE ROW LEVEL SECURITY; ALTER TABLE org_members                   FORCE ROW LEVEL SECURITY;
ALTER TABLE org_seats                     ENABLE ROW LEVEL SECURITY; ALTER TABLE org_seats                     FORCE ROW LEVEL SECURITY;
ALTER TABLE llm_calls                     ENABLE ROW LEVEL SECURITY; ALTER TABLE llm_calls                     FORCE ROW LEVEL SECURITY;
ALTER TABLE audit_log                     ENABLE ROW LEVEL SECURITY; ALTER TABLE audit_log                     FORCE ROW LEVEL SECURITY;
ALTER TABLE org_cohort_metrics_snapshots  ENABLE ROW LEVEL SECURITY; ALTER TABLE org_cohort_metrics_snapshots  FORCE ROW LEVEL SECURITY;

-- Owner policies for ja_app / ja_worker (exact match against transaction-local app.user_id)
CREATE POLICY p_users_owner        ON users                TO ja_app, ja_worker USING (id = current_app_user_id())           WITH CHECK (id = current_app_user_id());
CREATE POLICY p_sessions_owner     ON sessions             TO ja_app            USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_accounts_owner     ON accounts             TO ja_app            USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_passkeys_owner     ON passkeys             TO ja_app            USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_ext_pair_owner     ON extension_pair_codes TO ja_app            USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_profiles_owner     ON profiles             TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_truth_owner        ON truth_nodes          TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_evidence_owner     ON truth_evidence       TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_prefs_owner        ON user_preferences     TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_consents_owner     ON consents             TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_scores_owner       ON job_scores           TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_docs_owner         ON tailored_documents   TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_claims_owner       ON resume_claims        TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_apps_owner         ON applications         TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_appev_owner        ON application_events   TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_inbound_owner      ON inbound_emails       TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_relay_owner        ON relay_sessions       TO ja_app            USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_entitle_owner      ON entitlements         TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_purchases_owner    ON purchases            TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id());
CREATE POLICY p_llm_calls_owner    ON llm_calls            TO ja_app, ja_worker USING (user_id = current_app_user_id())      WITH CHECK (user_id = current_app_user_id() OR user_id IS NULL);
CREATE POLICY p_audit_log_insert   ON audit_log            FOR INSERT TO ja_app, ja_worker WITH CHECK (actor_user_id IS NULL OR actor_user_id = current_app_user_id());
CREATE POLICY p_audit_log_read     ON audit_log            FOR SELECT TO ja_app USING (actor_user_id = current_app_user_id());
CREATE POLICY p_coach_grant_cand   ON coach_access_grants  TO ja_app            USING (candidate_id = current_app_user_id()) WITH CHECK (candidate_id = current_app_user_id());
CREATE POLICY p_coach_grant_coach  ON coach_access_grants  FOR SELECT TO ja_app USING (coach_id = current_app_user_id());

-- Better-Auth lifecycle policies strictly scoped to ja_auth_webhook (zero access to truth_nodes, docs, or applications!)
CREATE POLICY p_users_auth_svc     ON users                TO ja_auth_webhook USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY p_sessions_auth_svc  ON sessions             TO ja_auth_webhook USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY p_accounts_auth_svc  ON accounts             TO ja_auth_webhook USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY p_passkeys_auth_svc  ON passkeys             TO ja_auth_webhook USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY p_ext_pair_auth_svc  ON extension_pair_codes TO ja_auth_webhook USING (TRUE) WITH CHECK (TRUE);

-- Least-privilege table & sequence grants
GRANT SELECT, INSERT, UPDATE, DELETE ON
    users, sessions, accounts, passkeys, extension_pair_codes,
    profiles, truth_nodes, truth_evidence, user_preferences, consents,
    job_scores, tailored_documents, resume_claims,
    applications, application_events, inbound_emails, relay_sessions,
    entitlements, purchases, coach_access_grants,
    orgs, org_cohorts, org_members, org_seats, llm_calls
    TO ja_app;
GRANT SELECT, INSERT ON audit_log TO ja_app;
GRANT SELECT ON
    skills_taxonomy, sponsor_registry, tracked_employers, employer_aliases,
    job_versions, ghost_signals, remote_config_releases, org_cohort_metrics_snapshots
    TO ja_app;
GRANT SELECT, INSERT, UPDATE ON jobs, extension_field_cache TO ja_app;
GRANT SELECT, INSERT ON adapter_runs TO ja_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON
    skills_taxonomy, sponsor_registry, tracked_employers, employer_aliases,
    jobs, job_versions, ghost_signals, extension_field_cache, adapter_runs,
    org_cohort_metrics_snapshots
    TO ja_worker;
GRANT SELECT ON remote_config_releases TO ja_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON
    users, profiles, truth_nodes, truth_evidence, user_preferences, consents,
    job_scores, tailored_documents, resume_claims,
    applications, application_events, inbound_emails,
    entitlements, purchases, llm_calls
    TO ja_worker;
GRANT INSERT ON audit_log TO ja_worker;
REVOKE UPDATE, DELETE ON audit_log FROM ja_app, ja_worker; -- Append-only immutable audit log
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ja_app, ja_worker;

GRANT SELECT, INSERT, UPDATE, DELETE ON sessions, accounts, verifications, passkeys, extension_pair_codes TO ja_auth_webhook;
GRANT SELECT, INSERT, UPDATE ON users TO ja_auth_webhook;
REVOKE ALL ON truth_nodes, truth_evidence, profiles, tailored_documents, resume_claims, applications, org_seats FROM ja_auth_webhook;

GRANT SELECT ON orgs, org_cohorts, org_seats, org_members, applications, org_cohort_metrics_snapshots TO ja_analytics;

-- Narrow SECURITY DEFINER lookup RPCs for unauthenticated webhook/relay entrypoints
CREATE OR REPLACE FUNCTION resolve_user_id_by_inbound_token(p_token TEXT)
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT id FROM users WHERE inbound_email_token = p_token AND deleted_at IS NULL LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION resolve_user_by_stripe_customer(p_customer_id TEXT)
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT user_id FROM entitlements WHERE stripe_customer_id = p_customer_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION consume_relay_session(p_code_verifier_sha256 CHAR(64))
RETURNS TABLE (session_id UUID, user_id UUID, job_ids UUID[])
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
    RETURN QUERY
    UPDATE relay_sessions rs
       SET consumed_at = NOW()
     WHERE rs.code_challenge_hash = p_code_verifier_sha256
       AND rs.consumed_at IS NULL
       AND rs.expires_at > NOW()
       AND (current_app_user_id() IS NULL OR rs.user_id = current_app_user_id())
    RETURNING rs.id, rs.user_id, rs.job_ids;
END;
$$;

REVOKE ALL ON FUNCTION resolve_user_id_by_inbound_token(TEXT)  FROM PUBLIC;
REVOKE ALL ON FUNCTION resolve_user_by_stripe_customer(TEXT)   FROM PUBLIC;
REVOKE ALL ON FUNCTION consume_relay_session(CHAR(64))         FROM PUBLIC;
GRANT EXECUTE ON FUNCTION resolve_user_id_by_inbound_token(TEXT)   TO ja_auth_webhook;
GRANT EXECUTE ON FUNCTION resolve_user_by_stripe_customer(TEXT) TO ja_auth_webhook;
GRANT EXECUTE ON FUNCTION consume_relay_session(CHAR(64))       TO ja_auth_webhook, ja_app;

-- B2B2C Org Membership Helper (SECURITY DEFINER prevents self-recursion on org_members RLS)
CREATE OR REPLACE FUNCTION is_active_org_member(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
    SELECT EXISTS (
        SELECT 1
          FROM org_members om
         WHERE om.org_id = p_org_id
           AND om.user_id = current_app_user_id()
           AND om.accepted_at IS NOT NULL
    );
$$;
REVOKE ALL ON FUNCTION is_active_org_member(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_active_org_member(UUID) TO ja_app;

-- Org-scoped RLS policies (protects org_seats.invited_email PII across tenants!)
CREATE POLICY p_orgs_member        ON orgs        TO ja_app USING (is_active_org_member(id))     WITH CHECK (is_active_org_member(id));
CREATE POLICY p_cohorts_member     ON org_cohorts TO ja_app USING (is_active_org_member(org_id)) WITH CHECK (is_active_org_member(org_id));
CREATE POLICY p_org_members_scope  ON org_members TO ja_app USING (user_id = current_app_user_id() OR is_active_org_member(org_id))
                                                            WITH CHECK (is_active_org_member(org_id));
CREATE POLICY p_org_seats_scope    ON org_seats   TO ja_app
    USING (
        redeemed_user_id = current_app_user_id()
        OR EXISTS (
            SELECT 1 FROM org_cohorts oc
             WHERE oc.id = org_seats.cohort_id AND is_active_org_member(oc.org_id)
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM org_cohorts oc
             WHERE oc.id = org_seats.cohort_id AND is_active_org_member(oc.org_id)
        )
    );

-- SECURITY DEFINER helper so coach RLS policies verify caller identity, active 14-day grant expiry & consent ledger
CREATE OR REPLACE FUNCTION has_active_coach_consent(p_candidate_id UUID, p_coach_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- Prevent any caller from probing consent status for another coach UUID
    IF p_coach_id IS NULL OR p_coach_id <> current_app_user_id() THEN
        RETURN FALSE;
    END IF;

    RETURN EXISTS (
        SELECT 1
          FROM coach_access_grants g
          JOIN org_members om
            ON om.org_id = g.org_id
           AND om.user_id = p_coach_id
           AND om.role = 'career_coach'
           AND om.accepted_at IS NOT NULL
         WHERE g.candidate_id = p_candidate_id
           AND g.coach_id = p_coach_id
           AND g.revoked_at IS NULL
           AND g.expires_at > NOW()
    )
    AND COALESCE((
        SELECT c.granted
          FROM consents c
         WHERE c.user_id = p_candidate_id
           AND c.purpose = 'coach_profile_access'
         ORDER BY c.recorded_at DESC
         LIMIT 1
    ), FALSE) = TRUE;
END;
$$;

REVOKE ALL ON FUNCTION has_active_coach_consent(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION has_active_coach_consent(UUID, UUID) TO ja_app;

-- Consent-gated Coach Read-Only Policies on profiles & truth_nodes
CREATE POLICY p_profiles_coach_read ON profiles
    FOR SELECT TO ja_app USING (has_active_coach_consent(profiles.user_id, current_app_user_id()));

CREATE POLICY p_truth_coach_read ON truth_nodes
    FOR SELECT TO ja_app USING (has_active_coach_consent(truth_nodes.user_id, current_app_user_id()));

-- Strict Aggregate-Only B2B2C Cohort Analytics RPC (k-anonymity >= 5 + small-n suppression)
CREATE OR REPLACE FUNCTION get_org_cohort_aggregate_metrics(p_org_id UUID)
RETURNS TABLE (
    org_id                       UUID,
    cohort_id                    UUID,
    cohort_name                  TEXT,
    active_candidates            BIGINT,
    total_applications_submitted BIGINT,
    total_interviews             BIGINT,
    total_offers                 BIGINT,
    interview_conversion_pct     NUMERIC
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
    IF NOT is_active_org_member(p_org_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED_ORG_ACCESS' USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        oc.org_id,
        oc.id                                                          AS cohort_id,
        oc.name                                                        AS cohort_name,
        COUNT(DISTINCT os.redeemed_user_id)                            AS active_candidates,
        CASE WHEN COUNT(DISTINCT a.id) FILTER (WHERE a.status <> 'approved') < 5 THEN NULL
             ELSE COUNT(DISTINCT a.id) FILTER (WHERE a.status <> 'approved') END AS total_applications_submitted,
        CASE WHEN COUNT(DISTINCT a.id) FILTER (WHERE a.status IN ('interview', 'offer', 'hired')) < 5 THEN NULL
             ELSE COUNT(DISTINCT a.id) FILTER (WHERE a.status IN ('interview', 'offer', 'hired')) END AS total_interviews,
        CASE WHEN COUNT(DISTINCT a.id) FILTER (WHERE a.status IN ('offer', 'hired')) < 5 THEN NULL
             ELSE COUNT(DISTINCT a.id) FILTER (WHERE a.status IN ('offer', 'hired')) END AS total_offers,
        CASE WHEN COUNT(DISTINCT a.id) FILTER (WHERE a.status IN ('interview', 'offer', 'hired')) < 5 THEN NULL
             ELSE ROUND(
                 100.0 * COUNT(DISTINCT a.id) FILTER (WHERE a.status IN ('interview', 'offer', 'hired'))
                 / NULLIF(COUNT(DISTINCT a.id) FILTER (WHERE a.status <> 'approved'), 0),
                 0
             ) END AS interview_conversion_pct
    FROM org_cohorts oc
    JOIN org_seats os
      ON os.cohort_id = oc.id AND os.status = 'redeemed'
    LEFT JOIN applications a
      ON a.user_id = os.redeemed_user_id
    WHERE oc.org_id = p_org_id
    GROUP BY oc.org_id, oc.id, oc.name
    HAVING COUNT(DISTINCT os.redeemed_user_id) >= 5;
END;
$$;

REVOKE ALL ON FUNCTION get_org_cohort_aggregate_metrics(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_org_cohort_aggregate_metrics(UUID) TO ja_app;

CREATE POLICY p_cohort_snapshots_member ON org_cohort_metrics_snapshots
    FOR SELECT TO ja_app USING (is_active_org_member(org_id));
