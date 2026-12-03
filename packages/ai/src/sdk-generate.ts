import { generateText, type LanguageModel } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { google } from '@ai-sdk/google';
import { openai } from '@ai-sdk/openai';

import type { GeneratePort } from './ports';
import type { ModelFamily, RouteDecision } from './route-table';

export function languageModelFor(family: ModelFamily, modelId: string): LanguageModel {
  if (family === 'anthropic') return anthropic(modelId);
  if (family === 'openai') return openai(modelId);
  return google(modelId);
}

export function createSdkGenerate(route: RouteDecision): GeneratePort {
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
