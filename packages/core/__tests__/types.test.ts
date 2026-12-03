import { describe, expect, it } from 'vitest';
import {
  CountryPackSchema,
  ExtensionDraftAnswersRequestSchema,
  FillPlanSchema,
  InboundEmailWebhookSchema,
  JdStructSchema,
  OnboardingInterviewResponseSchema,
  ScoreCardSchema,
  TailoredDocumentSchema,
  TailorRequestSchema,
  TruthNodeSchema,
} from '../src/types/index';

const SAMPLE_UUID = '11111111-1111-4111-8111-111111111111';
const SAMPLE_TS = '2026-12-03T10:00:00Z';

describe('@ja/core canonical Zod contracts', () => {
  it('validates TruthNode and OnboardingInterviewResponseSchema', () => {
    const node = TruthNodeSchema.parse({
      id: SAMPLE_UUID,
      user_id: SAMPLE_UUID,
      node_type: 'achievement',
      parent_node_id: null,
      canonical_text: 'Reduced PostgreSQL p99 latency by 34% across checkout queries',
      structured_data: { metric_value: '34%', skills: ['PostgreSQL'] },
      status: 'confirmed',
      source: 'resume_upload',
      extraction_conf: 0.96,
      confirmed_at: SAMPLE_TS,
      created_at: SAMPLE_TS,
      updated_at: SAMPLE_TS,
    });
    expect(node.status).toBe('confirmed');

    const interview = OnboardingInterviewResponseSchema.parse({
      assistant_reply: 'What measurable outcome did that migration achieve?',
      extracted_nodes: [
        {
          node_type: 'achievement',
          parent_node_id: null,
          text: 'Cut query latency by 34% across checkout services',
          structured: { metrics: ['34%'], skills: ['PostgreSQL'], country: null, cefr: null },
          source_quote: 'We cut query latency by 34%',
          requires_confirmation: true,
        },
      ],
      resolved_gap_ids: ['gap_1'],
      is_complete: false,
    });
    expect(interview.extracted_nodes).toHaveLength(1);
  });

  it('validates JdStructSchema', () => {
    const jd = JdStructSchema.parse({
      title_family: 'staff_backend_engineer',
      seniority: 'staff',
      years_experience: { min: 6, max: 10 },
      must_have_skills: ['TypeScript', 'PostgreSQL'],
      nice_to_have_skills: ['Kubernetes'],
      education: { level: 'bachelor', required: false },
      languages: [{ name: 'English', cefr_min: 'C1', required: true }],
      work_authorization_text: 'Sponsorship available for Employment Pass',
      sponsorship_mentioned_positive: true,
      sponsorship_mentioned_negative: false,
      location: { city: 'Singapore', country_code: 'SG', work_mode: 'hybrid' },
      salary: { min: 14000, max: 17500, currency: 'SGD', period: 'monthly' },
      employment_type: 'full_time',
      responsibilities: ['Design resilient distributed workflows'],
      red_flags: [],
      evergreen_phrases: [],
      prompt_injection_detected: false,
      confidence: 0.94,
    });
    expect(jd.location.country_code).toBe('SG');
  });

  it('validates CountryPackSchema', () => {
    const pack = CountryPackSchema.parse({
      pack_id: 'sg_apac',
      ruleset_version: '2.0.0',
      validation_status: 'verified_schema_pending_local_recruiter_signoff',
      countries: ['SG', 'MY', 'HK'],
      default_currency: 'SGD',
      salary_display_period: 'month',
      salary_includes_allowances_note: false,
      locales: ['en-GB', 'en-SG'],
      rtl_supported: false,
      paper_size: 'a4',
      max_pages_junior: 2,
      max_pages_senior: 2,
      date_format: 'MMM YYYY',
      rendercv_theme: 'classic_clean',
      forbidden_fields: ['photo', 'dob', 'marital_status'],
      opt_in_only_fields: ['work_pass_status'],
      recommended_fields: ['notice_period', 'work_authorization_banner'],
      section_order: ['summary', 'employment', 'skills', 'education'],
      lint_rules: {
        require_explicit_opt_in_consent_for_protected: true,
        flag_employment_gaps_months_gt: 6,
        require_cefr_for_languages: false,
        max_bullet_words: 24,
        enforce_rtl_logical_layout_when_arabic: false,
      },
      payments: { primary_provider: 'stripe', methods: ['card', 'paynow'], ppp_multiplier: 1 },
      regulatory_regime: {
        primary_laws: ['SG_PDPC_2026'],
        requires_transfer_risk_assessment: false,
        requires_sdaia_sccs: false,
        retention_default_days: 90,
      },
    });
    expect(pack.paper_size).toBe('a4');
  });

  it('validates ScoreCardSchema', () => {
    const dims = Array.from({ length: 10 }, (_, idx) => ({
      key: `dim_${idx + 1}`,
      label: `Dimension ${idx + 1}`,
      score: 8,
      max_points: 10,
      summary: 'Verified against ledger facts',
    }));
    const score = ScoreCardSchema.parse({
      id: SAMPLE_UUID,
      user_id: SAMPLE_UUID,
      job_id: SAMPLE_UUID,
      model_version: 'rubric_v2.0',
      hard_filter_passed: true,
      hard_filter_reasons: [],
      raw_rubric_score: 90,
      ghost_penalty_pts: 2,
      total_score: 88,
      grade: 'A',
      components: dims,
      top_reasons: ['Strong PostgreSQL match'],
      top_gaps: ['No Kubernetes evidence confirmed yet'],
      biggest_lever: 'Confirm Kubernetes production cluster experience (+4.0 pts)',
      ghost_risk: 'low',
      queue_status: 'pending',
      scored_at: SAMPLE_TS,
    });
    expect(score.grade).toBe('A');
  });

  it('validates TailoredDocumentSchema', () => {
    const doc = TailoredDocumentSchema.parse({
      id: SAMPLE_UUID,
      user_id: SAMPLE_UUID,
      job_id: SAMPLE_UUID,
      kind: 'resume',
      country_pack: 'sg_apac',
      pack_version: '2.0.0',
      rendercv_yaml: null,
      structured_content: {
        country_pack: 'sg_apac',
        summary: { text: 'Backend engineer focused on PostgreSQL systems.', truth_node_ids: [SAMPLE_UUID] },
        experience: [],
        skills_groups: [],
        education: [],
        languages: [],
        rendercv_yaml_overrides: { theme: 'classic', page_size: 'a4', max_pages: 2 },
        uncovered_gaps: [],
      },
      pdf_r2_key: null,
      docx_r2_key: null,
      page_count: 2,
      last_page_fill_pct: 78.5,
      ats_parse_score: 98.4,
      country_lint_passed: true,
      verifier_report: { overall_passed: true, results: [] },
      diff_summary: {},
      gap_questions: [],
      needs_reverify: false,
      export_verified: false,
      locked: false,
      version_num: 1,
      created_at: SAMPLE_TS,
      updated_at: SAMPLE_TS,
    });
    expect(doc.country_pack).toBe('sg_apac');
  });

  it('validates TailorRequest, ExtensionDraftAnswers, FillPlan, and InboundEmail', () => {
    expect(TailorRequestSchema.parse({}).kind).toBe('resume');
    const draftReq = ExtensionDraftAnswersRequestSchema.parse({
      job_id: SAMPLE_UUID,
      questions: [{ field_id: 'q_work_auth', label: 'Require sponsorship?', input_type: 'radio', options: ['Yes', 'No'] }],
    });
    expect(draftReq.questions).toHaveLength(1);
    const fillPlan = FillPlanSchema.parse({
      adapter_id: 'greenhouse',
      adapter_version: '1.0.0',
      job_id: SAMPLE_UUID,
      application_id: SAMPLE_UUID,
      actions: [],
      pdf_target_ref_id: 'resume_file',
      submit_anchor_found: true,
    });
    expect(fillPlan.submit_anchor_found).toBe(true);
    const inbound = InboundEmailWebhookSchema.parse({
      uid_token: '0123456789abcdef01234567',
      from_domain: 'greenhouse.io',
      subject: 'Thank you for applying',
      body_text: 'We received your application.',
      message_id: '<msg-1@greenhouse.io>',
      spf_pass: true,
      dkim_pass: true,
      received_at: SAMPLE_TS,
    });
    expect(inbound.spf_pass).toBe(true);
  });
});
