export const EXTENSION_HUMAN_SUBMIT_GATE = true as const;

export function humanMustSubmit(): true {
  return true;
}

export function copyKit(fields: Readonly<Record<string, string>>): string {
  return Object.entries(fields)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
}
