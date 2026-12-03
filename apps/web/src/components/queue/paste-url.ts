export const LINKEDIN_REFUSAL_COPY =
  'We respect LinkedIn terms and do not import linkedin.com job URLs. Paste the job description text instead.';

export function isLinkedInJobUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.toLowerCase();
    return host === 'linkedin.com' || host.endsWith('.linkedin.com');
  } catch {
    return /linkedin\.com/i.test(trimmed);
  }
}

export type PasteUrlResult =
  | { ok: true; url: string }
  | { ok: false; message: string };

export function parsePasteUrlInput(raw: string): PasteUrlResult {
  const url = raw.trim();
  if (!url) return { ok: false, message: 'Enter a job posting URL.' };
  if (isLinkedInJobUrl(url)) return { ok: false, message: LINKEDIN_REFUSAL_COPY };
  return { ok: true, url };
}