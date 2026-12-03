-- =============================================================================
-- 0004_export_guard.sql — Hard Database Export Guard & Document Immutability
-- Enforces 100% claim verification tied to user-owned confirmed/edited truth_nodes
-- =============================================================================

CREATE OR REPLACE FUNCTION assert_document_exportable(
    doc_id UUID,
    require_compiled BOOLEAN DEFAULT TRUE
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_doc_user_id       UUID;
    v_country_lint_ok   BOOLEAN;
    v_ats_score         NUMERIC(5,2);
    v_needs_reverify    BOOLEAN;
    v_total_claims      INT;
    v_invalid_claims    INT;
BEGIN
    SELECT user_id, country_lint_passed, ats_parse_score, needs_reverify
      INTO v_doc_user_id, v_country_lint_ok, v_ats_score, v_needs_reverify
      FROM tailored_documents
     WHERE id = doc_id;

    -- Explicit tenant ownership check (prevents cross-tenant probe through SECURITY DEFINER)
    IF v_doc_user_id IS NULL OR v_doc_user_id <> current_app_user_id() THEN
        RAISE EXCEPTION 'EXPORT_BLOCKED_UNVERIFIED_CLAIM: document % inaccessible', doc_id
            USING ERRCODE = 'P0001';
    END IF;

    IF v_needs_reverify THEN
        RAISE EXCEPTION 'EXPORT_BLOCKED_UNVERIFIED_CLAIM: document % requires re-verification after claim or truth node edit', doc_id
            USING ERRCODE = 'P0001';
    END IF;

    IF NOT v_country_lint_ok THEN
        RAISE EXCEPTION 'EXPORT_BLOCKED_UNVERIFIED_CLAIM: document % failed country compliance lint', doc_id
            USING ERRCODE = 'P0001';
    END IF;

    IF require_compiled AND (v_ats_score IS NULL OR v_ats_score < 95.00) THEN
        RAISE EXCEPTION 'EXPORT_BLOCKED_UNVERIFIED_CLAIM: document % ATS parse score (%) below 95.00 threshold', doc_id, COALESCE(v_ats_score::TEXT, 'NULL')
            USING ERRCODE = 'P0001';
    END IF;

    SELECT COUNT(*) INTO v_total_claims
      FROM resume_claims
     WHERE document_id = doc_id;

    IF v_total_claims = 0 THEN
        RAISE EXCEPTION 'EXPORT_BLOCKED_UNVERIFIED_CLAIM: document % has zero provenance claims', doc_id
            USING ERRCODE = 'P0001';
    END IF;

    SELECT COUNT(*) INTO v_invalid_claims
      FROM resume_claims c
     WHERE c.document_id = doc_id
       AND (
           c.verified = FALSE
           OR c.user_id <> v_doc_user_id
           OR cardinality(c.truth_node_ids) = 0
           OR EXISTS (
               SELECT 1
                 FROM unnest(c.truth_node_ids) AS fid
                 LEFT JOIN truth_nodes tn ON tn.id = fid
                WHERE tn.id IS NULL
                   OR tn.user_id <> v_doc_user_id
                   OR tn.status NOT IN ('confirmed', 'edited')
           )
       );

    IF v_invalid_claims > 0 THEN
        RAISE EXCEPTION 'EXPORT_BLOCKED_UNVERIFIED_CLAIM: document % contains % unverified or unconfirmed claims', doc_id, v_invalid_claims
            USING ERRCODE = 'P0001';
    END IF;

    RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION assert_document_exportable(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assert_document_exportable(UUID, BOOLEAN) TO ja_app, ja_worker;

CREATE OR REPLACE FUNCTION prevent_locked_document_mutation() RETURNS TRIGGER AS $$
BEGIN
    -- Permit cascading deletion strictly inside verified GDPR/PDPA/DPDP purge transactions
    IF TG_OP = 'DELETE' AND current_setting('app.allow_gdpr_purge', true) = 'true' THEN
        RETURN OLD;
    END IF;
    IF OLD.locked = TRUE THEN
        RAISE EXCEPTION 'IMMUTABLE_DOCUMENT: tailored_document % is locked after submission', OLD.id
            USING ERRCODE = 'P0002';
    END IF;
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tailored_docs_immutable
    BEFORE UPDATE OR DELETE ON tailored_documents
    FOR EACH ROW EXECUTE FUNCTION prevent_locked_document_mutation();
