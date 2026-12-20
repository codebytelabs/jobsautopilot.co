import { z } from 'zod';
import { CvProfileV2Schema } from './cv-canonical';
import {
  AnswerVaultSchema,
  CvArchetypeIdSchema,
  CvVisualThemeSchema,
} from './studio-v3';

export * from './studio-v3';

export const AutopilotModeSchema = z.enum(['full_autopilot', 'dream_review', 'copilot']);
export type AutopilotMode = z.infer<typeof AutopilotModeSchema>;

export const StretchModeSchema = z.enum(['strict', 'smart_restitch', 'stretch_pivot']);
export type StretchMode = z.infer<typeof StretchModeSchema>;

export const WorkArrangementSchema = z.enum(['remote', 'hybrid', 'onsite']);
export type WorkArrangement = z.infer<typeof WorkArrangementSchema>;

export const ActionHoldReasonSchema = z.enum([
  'dream_role_hold',
  'captcha_or_login',
  'portal_1click',
  'copilot_review',
]);
export type ActionHoldReason = z.infer<typeof ActionHoldReasonSchema>;

export const ApplicationSubmissionSchema = z.object({
  kind: z.literal('self_reported'),
  confirmedAt: z.string().min(1),
});
export type ApplicationSubmission = z.infer<typeof ApplicationSubmissionSchema>;

export const ApplicationStageSchema = z.enum([
  'auto_applied',
  'needs_1click',
  'screening',
  'interview',
  'offer',
  'archived',
]);
export type ApplicationStage = z.infer<typeof ApplicationStageSchema>;

export const BaseCvExperienceSchema = z.object({
  id: z.string().min(1),
  roleTitle: z.string().min(1),
  company: z.string().min(1),
  period: z.string(),
  location: z.string(),
  bullets: z.array(z.string().min(1)).min(1),
});
export type BaseCvExperience = z.infer<typeof BaseCvExperienceSchema>;

export const BaseCvProfileSchema = z.object({
  fullName: z.string(),
  headline: z.string(),
  location: z.string(),
  email: z.string().optional(),
  phone: z.string().optional(),
  linkedinUrl: z.string().optional(),
  githubUrl: z.string().optional(),
  portfolioUrl: z.string().optional(),
  summary: z.string(),
  skills: z.array(z.string().min(1)),
  education: z.string(),
  languages: z.array(z.string().min(1)),
  experiences: z.array(BaseCvExperienceSchema),
  sourceFileName: z.string(),
  updatedAt: z.string(),
  v2: CvProfileV2Schema.optional(),
});
export type BaseCvProfile = z.infer<typeof BaseCvProfileSchema>;

export const ProfileLoopStatsSchema = z.object({
  matchedCount: z.number().int().nonnegative(),
  restitchedCount: z.number().int().nonnegative(),
  autoAppliedCount: z.number().int().nonnegative(),
  needsActionCount: z.number().int().nonnegative(),
  repliesCount: z.number().int().nonnegative(),
});
export type ProfileLoopStats = z.infer<typeof ProfileLoopStatsSchema>;

export const ProfileLoopSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  roleTitles: z.array(z.string().min(1)).min(1),
  targetCountries: z.array(z.string().min(1)).min(1),
  workModes: z.array(WorkArrangementSchema).min(1),
  minSalaryUsd: z.number().int().nonnegative(),
  currency: z.string().length(3),
  stretchMode: StretchModeSchema,
  autopilotMode: AutopilotModeSchema,
  dreamThreshold: z.number().int().min(75).max(99),
  dailyLimit: z.number().int().min(1).max(30),
  visaSponsorshipNeeded: z.boolean(),
  isActive: z.boolean(),
  highlightedSkills: z.array(z.string().min(1)),
  accentAngle: z.string(),
  isSuggested: z.boolean().optional(),
  stats: ProfileLoopStatsSchema,
});
export type ProfileLoop = z.infer<typeof ProfileLoopSchema>;

export const RestitchedBulletDiffSchema = z.object({
  id: z.string().min(1),
  experienceLabel: z.string().min(1),
  originalBullet: z.string().min(1),
  restitchedBullet: z.string().min(1),
  matchedKeywords: z.array(z.string()),
  groundedFactLabel: z.string().min(1),
});
export type RestitchedBulletDiff = z.infer<typeof RestitchedBulletDiffSchema>;

export const ScreeningQaItemSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1),
  needsHumanInput: z.boolean(),
});
export type ScreeningQaItem = z.infer<typeof ScreeningQaItemSchema>;

export const RestitchedCvPacketSchema = z.object({
  tailoredHeadline: z.string().min(1),
  tailoredSummary: z.string().min(1),
  reorderedSkills: z.array(z.string().min(1)),
  bulletDiffs: z.array(RestitchedBulletDiffSchema),
  screeningQa: z.array(ScreeningQaItemSchema),
  atsCompatibilityScore: z.number().int().min(0).max(100),
});
export type RestitchedCvPacket = z.infer<typeof RestitchedCvPacketSchema>;

export const PostingEvidenceSchema = z.object({
  sourceKind: z.enum(['official_ats', 'aggregator', 'pasted', 'sample', 'unknown']),
  postingKey: z.string().min(1),
  applyUrl: z.string().nullable(),
  checkedAt: z.string().nullable(),
  publication: z.enum(['listed', 'closed', 'unknown']),
  workMode: z.enum(['onsite', 'hybrid', 'remote', 'unknown']),
  countryCodes: z.array(z.string().min(2).max(24)),
  remoteEligibility: z.object({
    kind: z.enum(['worldwide', 'restricted', 'unknown']),
    countryCodes: z.array(z.string().min(2).max(24)),
  }),
  sponsorship: z.enum(['offered', 'not_offered', 'unknown']),
  salary: z
    .object({
      min: z.number().nonnegative(),
      max: z.number().nonnegative().optional(),
      currency: z.string().length(3),
      period: z.enum(['hour', 'month', 'year']),
      source: z.enum(['employer', 'user_pasted']),
    })
    .nullable(),
  publishedAt: z.string().nullable().optional(),
});
export type PostingEvidence = z.infer<typeof PostingEvidenceSchema>;

export const PortalJobSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string(),
  countryCode: z.string().min(1).max(24),
  workMode: WorkArrangementSchema,
  salaryLabel: z.string(),
  salaryMinUsd: z.number().int().nonnegative(),
  atsProvider: z.enum(['Greenhouse', 'Lever', 'Ashby', 'SmartRecruiters', 'Workday', 'Direct', 'Recruitee']),
  directAutoApplySupported: z.boolean(),
  hasCaptchaOrLoginWall: z.boolean(),
  visaFriendly: z.boolean(),
  verifiedActive: z.boolean(),
  postedAgo: z.string().min(1),
  matchedLoopId: z.string().min(1),
  matchScore: z.number().int().min(0).max(100),
  matchReasons: z.array(z.string().min(1)),
  requiredSkills: z.array(z.string().min(1)),
  descriptionSummary: z.string(),
  sourceUrl: z.string(),
  status: z.enum(['discovered', 'queued', 'needs_1click', 'applied', 'skipped']),
  posting: PostingEvidenceSchema.optional(),
});
export type PortalJob = z.infer<typeof PortalJobSchema>;

export const AutopilotActivityEventSchema = z.object({
  id: z.string().min(1),
  timestampLabel: z.string().min(1),
  loopId: z.string().min(1),
  loopName: z.string().min(1),
  jobId: z.string().optional(),
  company: z.string().min(1),
  roleTitle: z.string().min(1),
  actionType: z.enum([
    'discovered',
    'restitched',
    'packet_prepared',
    'submission_recorded',
    'submission_undone',
    'auto_applied',
    'held_dream_role',
    'paused_captcha',
    'reply_received',
  ]),
  summary: z.string().min(1),
});
export type AutopilotActivityEvent = z.infer<typeof AutopilotActivityEventSchema>;

export const PageDensitySchema = z.enum(['auto', '1_page_compact', '2_page_balanced', 'full_unabridged']);
export type PageDensityMode = z.infer<typeof PageDensitySchema>;

export const StudioJobSnapshotSchema = z.object({
  jobId: z.string().min(1),
  summaryOverride: z.string().optional(),
  bulletOverrides: z.record(z.string(), z.string()),
  hiddenBulletIds: z.array(z.string()),
  pageDensity: PageDensitySchema.optional(),
  visualTheme: CvVisualThemeSchema.optional(),
  archetype: CvArchetypeIdSchema.optional(),
  aiPacket: RestitchedCvPacketSchema.optional(),
  updatedAt: z.string(),
});
export type StudioJobSnapshot = z.infer<typeof StudioJobSnapshotSchema>;

export const AppliedApplicationSchema = z.object({
  id: z.string().min(1),
  jobId: z.string().min(1),
  loopId: z.string().min(1),
  loopName: z.string().min(1),
  company: z.string().min(1),
  roleTitle: z.string().min(1),
  location: z.string(),
  salaryLabel: z.string(),
  atsProvider: z.string().min(1),
  matchScore: z.number().int().min(0).max(100),
  stage: ApplicationStageSchema,
  holdReason: ActionHoldReasonSchema.optional(),
  appliedVia: z.enum(['autopilot_24_7', '1click_approved', 'browser_companion']),
  appliedAtLabel: z.string().min(1),
  latestNote: z.string().min(1),
  restitchedPacket: RestitchedCvPacketSchema,
  interviewPrepPoints: z.array(z.string().min(1)),
  frozenSnapshot: StudioJobSnapshotSchema.optional(),
  submission: ApplicationSubmissionSchema.nullable().optional(),
  submissionUnverified: z.boolean().optional(),
});
export type AppliedApplication = z.infer<typeof AppliedApplicationSchema>;

export const AutopilotGlobalSettingsSchema = z.object({
  masterAutopilotEnabled: z.boolean(),
  dailyApplicationCap: z.number().int().min(1).max(30),
  dreamRoleThreshold: z.number().int().min(80).max(99),
  holdDreamRolesForReview: z.boolean(),
  pauseOnCaptchaOrLogin: z.boolean(),
  preferVisaSponsors: z.boolean(),
  blockedCompanies: z.array(z.string()),
  inboundTrackingEmail: z.string().email().or(z.literal('')),
  onboardingCompleted: z.boolean(),
  lastCycleAtLabel: z.string().min(1),
  openEndedPrompt: z.string().optional(),
  preferredArchetype: CvArchetypeIdSchema.optional(),
  preferredVisualTheme: CvVisualThemeSchema.optional(),
});
export type AutopilotGlobalSettings = z.infer<typeof AutopilotGlobalSettingsSchema>;

export const AutopilotWorkspaceStateSchema = z.object({
  baseCv: BaseCvProfileSchema,
  loops: z.array(ProfileLoopSchema),
  jobs: z.array(PortalJobSchema),
  applications: z.array(AppliedApplicationSchema),
  activityFeed: z.array(AutopilotActivityEventSchema),
  settings: AutopilotGlobalSettingsSchema,
  answerVault: AnswerVaultSchema.optional(),
  studioSnapshotsByJob: z.record(z.string(), StudioJobSnapshotSchema).optional(),
  schemaVersion: z.number().int().nonnegative().optional(),
  workspaceKind: z.enum(['pilot', 'demo']).optional(),
});
export type AutopilotWorkspaceState = z.infer<typeof AutopilotWorkspaceStateSchema>;
