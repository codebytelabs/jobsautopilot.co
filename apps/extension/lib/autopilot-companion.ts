import type { AnswerVault, ProfileLoop, RestitchedCvPacket, ScreeningQaItem } from '@ja/core/types';
import { resolveAdapter } from '../adapters/registry';
import { classifyField, type FieldSnapshot } from './honeypot-filter';
import {
  parseStagedPacketFromMessage,
  resolveContactAndVaultValue,
  type StagedApplicationPacket,
} from './packet-bridge';

export type { StagedApplicationPacket };
export { parseStagedPacketFromMessage };

export type CompanionStatus =
  | 'ready_quick_fill' | 'pause_captcha_or_login' | 'pause_eeo_attestation' | 'dream_role_confirm';

export interface CompanionFieldInput {
  key: string;
  snapshot: FieldSnapshot;
  kind?: 'headline' | 'summary' | 'skills' | 'screening_qa' | 'contact' | 'unknown' | undefined;
  questionText?: string | undefined;
}

export interface CompanionPageSignals {
  pageUrl: string;
  hasCaptcha: boolean;
  hasLoginWall: boolean;
  matchScore?: number | undefined;
  fields: readonly CompanionFieldInput[];
}

export interface CompanionCandidateBasics {
  fullName: string;
  email: string;
  phone?: string | undefined;
}

export interface PreparedQuickFillPlan {
  status: CompanionStatus;
  adapterId: string;
  loopId: string;
  loopName: string;
  matchScore: number;
  fieldValues: Record<string, string>;
  skippedHoneypotKeys: string[];
  skippedSensitiveKeys: string[];
  screeningDraftCount: number;
}

function fieldBlob(field: CompanionFieldInput): string {
  const { labelText, name, id } = field.snapshot;
  return `${field.questionText ?? ''} ${labelText ?? ''} ${name ?? ''} ${id ?? ''}`.toLowerCase();
}

function pickScreeningAnswer(query: string, items: readonly ScreeningQaItem[], allowFallback: boolean): string | null {
  const eligible = items.filter((item) => !item.needsHumanInput && item.answer.trim().length > 0);
  if (eligible.length === 0) return null;
  const tokens = query.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
  let best: ScreeningQaItem | undefined;
  let bestHits = 0;
  for (const item of eligible) {
    const hits = tokens.filter((t) => item.question.toLowerCase().includes(t)).length;
    if (hits > bestHits) {
      bestHits = hits;
      best = item;
    }
  }
  return best ? best.answer : allowFallback ? (eligible[0]?.answer ?? null) : null;
}

function resolveFieldValue(
  field: CompanionFieldInput,
  packet: RestitchedCvPacket,
  basics?: CompanionCandidateBasics,
  vault?: AnswerVault,
  baseName?: string,
): { value: string; isScreening: boolean } | null {
  const blob = fieldBlob(field);
  if (/\b(submit|apply[-_]?btn)\b/.test(blob)) return null;
  if (vault) {
    const vaultHit = resolveContactAndVaultValue(blob, vault, basics, baseName);
    if (vaultHit) return { value: vaultHit, isScreening: false };
  }
  const cvMap: Array<[boolean, string]> = [
    [field.kind === 'headline' || /\b(headline|current\s*title|role\s*title)\b/.test(blob), packet.tailoredHeadline],
    [field.kind === 'summary' || /\b(summary|cover|about|bio)\b/.test(blob), packet.tailoredSummary],
    [field.kind === 'skills' || /\bskills?\b/.test(blob), packet.reorderedSkills.join(', ')],
  ];
  const cvHit = cvMap.find(([match]) => match);
  if (cvHit) return { value: cvHit[1], isScreening: false };
  if (field.kind === 'screening_qa' || field.questionText) {
    const ans = pickScreeningAnswer(blob, packet.screeningQa, field.kind === 'screening_qa');
    return ans ? { value: ans, isScreening: true } : null;
  }
  if (basics && /\b(full\s*)?name\b/.test(blob)) return { value: basics.fullName, isScreening: false };
  if (basics && /\bemail\b/.test(blob)) return { value: basics.email, isScreening: false };
  if (basics?.phone && /\b(phone|mobile|tel)\b/.test(blob)) return { value: basics.phone, isScreening: false };
  const qaMatch = pickScreeningAnswer(blob, packet.screeningQa, false);
  return qaMatch ? { value: qaMatch, isScreening: true } : null;
}

export function classifyCompanionStatus(signals: CompanionPageSignals, loop: ProfileLoop, packet: RestitchedCvPacket, hasSensitiveField: boolean): CompanionStatus {
  if (signals.hasCaptcha || signals.hasLoginWall) return 'pause_captcha_or_login';
  if (hasSensitiveField) return 'pause_eeo_attestation';
  const score = signals.matchScore ?? packet.atsCompatibilityScore;
  if (loop.autopilotMode === 'copilot') return 'dream_role_confirm';
  if (loop.autopilotMode === 'dream_review' && score >= loop.dreamThreshold) return 'dream_role_confirm';
  return 'ready_quick_fill';
}

function collectFieldValues(
  fillable: readonly CompanionFieldInput[],
  packet: RestitchedCvPacket,
  basics?: CompanionCandidateBasics,
  vault?: AnswerVault,
  baseName?: string,
): { fieldValues: Record<string, string>; screeningDraftCount: number } {
  const fieldValues: Record<string, string> = {};
  let screeningDraftCount = 0;
  for (const field of fillable) {
    const resolved = resolveFieldValue(field, packet, basics, vault, baseName);
    if (resolved && resolved.value.trim().length > 0) {
      fieldValues[field.key] = resolved.value;
      if (resolved.isScreening) screeningDraftCount += 1;
    }
  }
  return { fieldValues, screeningDraftCount };
}

function partitionFillable(fields: readonly CompanionFieldInput[]): {
  fillable: CompanionFieldInput[];
  skippedHoneypotKeys: string[];
  skippedSensitiveKeys: string[];
} {
  const skippedHoneypotKeys: string[] = [];
  const skippedSensitiveKeys: string[] = [];
  const fillable: CompanionFieldInput[] = [];
  for (const field of fields) {
    const kind = classifyField(field.snapshot);
    if (kind === 'skip_honeypot') skippedHoneypotKeys.push(field.key);
    else if (kind === 'skip_sensitive') skippedSensitiveKeys.push(field.key);
    else fillable.push(field);
  }
  return { fillable, skippedHoneypotKeys, skippedSensitiveKeys };
}

export function prepareQuickFillPlan(
  signals: CompanionPageSignals,
  loop: ProfileLoop,
  packet: RestitchedCvPacket,
  basics?: CompanionCandidateBasics,
  staged?: StagedApplicationPacket,
): PreparedQuickFillPlan {
  const effectivePacket = staged?.packet ?? packet;
  const { fillable, skippedHoneypotKeys, skippedSensitiveKeys } = partitionFillable(signals.fields);
  const status = classifyCompanionStatus(signals, loop, effectivePacket, skippedSensitiveKeys.length > 0);
  const collected =
    status === 'pause_captcha_or_login'
      ? { fieldValues: {}, screeningDraftCount: 0 }
      : collectFieldValues(
          fillable,
          effectivePacket,
          basics,
          staged?.answerVault,
          staged?.baseCv?.fullName,
        );
  return {
    status, adapterId: resolveAdapter(signals.pageUrl).id, loopId: loop.id, loopName: loop.name,
    matchScore: signals.matchScore ?? effectivePacket.atsCompatibilityScore,
    ...collected, skippedHoneypotKeys, skippedSensitiveKeys,
  };
}