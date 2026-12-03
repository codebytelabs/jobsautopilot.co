import { assertWithinBudget } from './budget-guard';
import { buildRepairPrompt, tryParseModelJson } from './json-text';
import { redactPii, restoreJsonValue, type RedactOptions } from './pii-redactor';
import type { GeneratePort } from './ports';
import { loadPrompt } from './prompt-loader';
import { selectRoute, type RouteDecision, type TaskName } from './route-table';
import { buildLlmTelemetry, estimateTokens, type LlmTelemetryRecord } from './telemetry';
import type { BudgetPlan } from './budget-guard';

export class SchemaRepairError extends Error {
  readonly attempts: number;

  constructor(attempts: number) {
    super(`Model JSON invalid after ${attempts} attempts`);
    this.name = 'SchemaRepairError';
    this.attempts = attempts;
  }
}

export interface RouterCallInput {
  readonly task: TaskName;
  readonly text: string;
  readonly generate: GeneratePort;
  readonly plan: BudgetPlan;
  readonly spentTodayUsd: number;
  readonly callCostUsd: number;
  readonly purpose: string;
  readonly allowContactFields?: boolean;
  readonly nowMs?: () => number;
}

export interface RouterCallResult {
  readonly route: RouteDecision;
  readonly output: unknown;
  readonly text: string;
  readonly telemetry: LlmTelemetryRecord;
}

interface ParsedModel {
  readonly json: unknown;
  readonly raw: string;
}

export function renderPrompt(body: string, redactedUser: string): string {
  return `${body}\n\nINPUT:\n${redactedUser}`;
}

export async function runRoutedCall(input: RouterCallInput): Promise<RouterCallResult> {
  const route = selectRoute(input.task);
  const redaction = redactPii(input.text, redactOptions(input.allowContactFields));
  const request = renderPrompt(loadPrompt(route.promptId).body, redaction.redacted);
  assertWithinBudget({
    plan: input.plan,
    spentTodayUsd: input.spentTodayUsd,
    callCostUsd: input.callCostUsd,
  });
  const clock = input.nowMs ?? Date.now;
  const started = clock();
  const completed = await completeJson(input.generate, request);
  const output = restoreJsonValue(completed.json, redaction);
  return {
    route,
    output,
    text: JSON.stringify(output),
    telemetry: telemetryFor(input, route, request, completed.raw, clock() - started),
  };
}

function redactOptions(flag: boolean | undefined): RedactOptions | undefined {
  if (flag === true) return { allowContactFields: true };
  return undefined;
}

async function completeJson(generate: GeneratePort, request: string): Promise<ParsedModel> {
  const first = await generate(request);
  const parsed = tryParseModelJson(first);
  if (parsed.ok) return { json: parsed.value, raw: first };
  const second = await generate(buildRepairPrompt(first));
  const repaired = tryParseModelJson(second);
  if (repaired.ok) return { json: repaired.value, raw: second };
  throw new SchemaRepairError(2);
}

function telemetryFor(
  input: RouterCallInput,
  route: RouteDecision,
  request: string,
  raw: string,
  latencyMs: number,
): LlmTelemetryRecord {
  const tokensIn = estimateTokens(request);
  const tokensOut = estimateTokens(raw);
  return buildLlmTelemetry({
    redactedRequest: request,
    purpose: input.purpose,
    model: route.modelId,
    tokensIn,
    tokensOut,
    cacheReadTokens: route.promptCache ? tokensIn : 0,
    costUsd: input.callCostUsd,
    latencyMs,
    status: 'ok',
  });
}
