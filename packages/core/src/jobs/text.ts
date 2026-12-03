export function normalizeToken(value: string): string {
  const folded = value.normalize('NFKD').replace(/\p{M}/gu, '');
  return folded.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function canonicalMaterial(
  company: string,
  title: string,
  countryCode: string,
  cityOrRemote: string,
): string {
  return [company, title, countryCode, cityOrRemote].map(normalizeToken).join('|');
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(toHex).join('');
}

function toHex(byte: number): string {
  return byte.toString(16).padStart(2, '0');
}
