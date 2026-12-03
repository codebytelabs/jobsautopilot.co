export type JsonParseResult =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false };

export function tryParseModelJson(text: string): JsonParseResult {
  const direct = parseJson(text.trim());
  if (direct.ok) return direct;
  return parseEmbeddedObject(text);
}

export function buildRepairPrompt(invalid: string): string {
  return `Return only one JSON value. Repair this output:\n${invalid}`;
}

function parseEmbeddedObject(text: string): JsonParseResult {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return { ok: false };
  return parseJson(text.slice(start, end + 1));
}

function parseJson(text: string): JsonParseResult {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}
