import { z } from 'zod';

export const TruthNodeTypeSchema = z.enum([
  'employment',
  'achievement',
  'skill',
  'education',
  'certification',
  'project',
  'language',
  'award',
  'work_authorization',
  'preference',
  'contact',
]);
export type TruthNodeType = z.infer<typeof TruthNodeTypeSchema>;

export const TruthNodeStatusSchema = z.enum(['extracted', 'confirmed', 'edited', 'rejected']);
export type TruthNodeStatus = z.infer<typeof TruthNodeStatusSchema>;

export const TruthNodeSourceSchema = z.enum([
  'resume_upload',
  'interview',
  'manual_edit',
  'gap_answer',
  'linkedin_export',
]);
export type TruthNodeSource = z.infer<typeof TruthNodeSourceSchema>;

export const TruthEvidenceKindSchema = z.enum([
  'resume_span',
  'credential_url',
  'certificate_pdf',
  'github_repo',
  'portfolio_url',
  'interview_transcript',
]);
export type TruthEvidenceKind = z.infer<typeof TruthEvidenceKindSchema>;

export const TruthEvidenceSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  truth_node_id: z.string().uuid(),
  evidence_kind: TruthEvidenceKindSchema,
  evidence_ref: z.string().min(1),
  sha256_digest: z.string().length(64).nullable(),
  created_at: z.string().datetime(),
});
export type TruthEvidence = z.infer<typeof TruthEvidenceSchema>;

export const TruthNodeSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  node_type: TruthNodeTypeSchema,
  parent_node_id: z.string().uuid().nullable(),
  canonical_text: z.string().trim().min(1),
  structured_data: z.record(z.string(), z.unknown()).default({}),
  status: TruthNodeStatusSchema,
  source: TruthNodeSourceSchema,
  extraction_conf: z.number().min(0).max(1).nullable(),
  confirmed_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type TruthNode = z.infer<typeof TruthNodeSchema>;

export const CreateTruthNodeRequestSchema = z.object({
  node_type: TruthNodeTypeSchema,
  parent_node_id: z.string().uuid().nullable().optional(),
  canonical_text: z.string().trim().min(1).max(2000),
  structured_data: z.record(z.string(), z.unknown()).default({}),
  source: TruthNodeSourceSchema.default('manual_edit'),
});
export type CreateTruthNodeRequest = z.infer<typeof CreateTruthNodeRequestSchema>;

export const PatchTruthNodeRequestSchema = z.object({
  canonical_text: z.string().trim().min(1).max(2000).optional(),
  structured_data: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(['confirmed', 'edited', 'rejected']),
});
export type PatchTruthNodeRequest = z.infer<typeof PatchTruthNodeRequestSchema>;

export const BatchConfirmTruthNodesRequestSchema = z.object({
  node_ids: z.array(z.string().uuid()).min(1).max(200),
});
export type BatchConfirmTruthNodesRequest = z.infer<typeof BatchConfirmTruthNodesRequestSchema>;

export const InterviewExtractedNodeSchema = z.object({
  node_type: TruthNodeTypeSchema,
  parent_node_id: z.string().uuid().nullable(),
  text: z.string().min(1),
  structured: z.object({
    metrics: z.array(z.string()),
    skills: z.array(z.string()),
    country: z.string().nullable(),
    cefr: z.string().nullable(),
  }),
  source_quote: z.string().min(1),
  requires_confirmation: z.literal(true),
});
export type InterviewExtractedNode = z.infer<typeof InterviewExtractedNodeSchema>;

export const OnboardingInterviewResponseSchema = z.object({
  assistant_reply: z.string().min(1),
  extracted_nodes: z.array(InterviewExtractedNodeSchema),
  resolved_gap_ids: z.array(z.string()),
  is_complete: z.boolean(),
});
export type OnboardingInterviewResponse = z.infer<typeof OnboardingInterviewResponseSchema>;
