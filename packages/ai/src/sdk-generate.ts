import { generateText, type LanguageModel } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { google } from '@ai-sdk/google';
import { openai } from '@ai-sdk/openai';

import { createOpenRouterGenerate } from './openrouter';
import type { GeneratePort } from './ports';
import type { ModelFamily, RouteDecision } from './route-table';

export function languageModelFor(family: ModelFamily, modelId: string): LanguageModel {
  if (family === 'anthropic') return anthropic(modelId);
  if (family === 'openai') return openai(modelId);
  if (family === 'openrouter') {
    throw new Error(`OpenRouter model ${modelId} uses createOpenRouterGenerate(), not languageModelFor()`);
  }
  return google(modelId);
}

export function createSdkGenerate(route: RouteDecision): GeneratePort {
  if (route.modelFamily === 'openrouter') {
    return createOpenRouterGenerate({
      model: route.modelId,
      temperature: route.temperature,
      maxTokens: route.maxOutputTokens,
      jsonMode: true,
    });
  }
  const model = languageModelFor(route.modelFamily, route.modelId);
  return async (prompt: string): Promise<string> => {
    const result = await generateText({
      model,
      prompt,
      temperature: route.temperature,
      maxTokens: route.maxOutputTokens,
    });
    return result.text;
  };
}
