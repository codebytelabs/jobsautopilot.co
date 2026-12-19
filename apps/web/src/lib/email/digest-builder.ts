import { SITE_URL } from '../seo/site-metadata';

export interface DigestJobItem {
  readonly title: string;
  readonly company: string;
  readonly location: string;
  readonly matchScore: number;
  readonly sourceUrl: string;
  readonly postedAgo?: string | undefined;
}

export interface BuildMatchDigestInput {
  readonly roleTitle?: string | undefined;
  readonly jobs?: readonly DigestJobItem[] | undefined;
  readonly studioBaseUrl?: string | undefined;
}

export interface BuiltDigestEmail {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly jobCount: number;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sanitizeUrl(rawUrl: string, fallbackUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : fallbackUrl;
  } catch {
    return fallbackUrl;
  }
}

function normalizeScore(score: number): number {
  if (!Number.isFinite(score)) return 85;
  return Math.round(Math.max(0, Math.min(100, score)));
}

function buildDefaultJobs(roleTitle: string | undefined, baseUrl: string): DigestJobItem[] {
  const focus = roleTitle?.trim() || 'Senior Software Engineer';
  return [
    {
      title: focus,
      company: 'Linear',
      location: 'Remote (US / EU)',
      matchScore: 94,
      sourceUrl: `${baseUrl}/jobs`,
      postedAgo: '1d ago',
    },
    {
      title: `Staff ${focus}`.replace(/^Staff\s+Staff\s+/i, 'Staff '),
      company: 'Supabase',
      location: 'Worldwide Remote',
      matchScore: 91,
      sourceUrl: `${baseUrl}/jobs`,
      postedAgo: '2d ago',
    },
    {
      title: `${focus} — Platform`,
      company: 'Grafana Labs',
      location: 'London / Remote EU',
      matchScore: 88,
      sourceUrl: `${baseUrl}/jobs`,
      postedAgo: '3d ago',
    },
  ];
}

function studioHrefForJob(baseUrl: string, job: DigestJobItem): string {
  const params = new URLSearchParams({
    title: job.title.slice(0, 80),
    company: job.company.slice(0, 60),
  });
  return `${baseUrl}/studio?${params.toString()}`;
}

function renderJobCardHtml(job: DigestJobItem, baseUrl: string): string {
  const score = normalizeScore(job.matchScore);
  const employerUrl = escapeHtml(sanitizeUrl(job.sourceUrl, `${baseUrl}/jobs`));
  const studioUrl = escapeHtml(studioHrefForJob(baseUrl, job));
  const freshness = job.postedAgo ? ` · ${escapeHtml(job.postedAgo)}` : '';
  return `<div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:12px;background:#ffffff;">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
    <div>
      <div style="font-size:15px;font-weight:600;color:#0f172a;margin-bottom:4px;">${escapeHtml(job.title)}</div>
      <div style="font-size:13px;color:#475569;">${escapeHtml(job.company)} · ${escapeHtml(job.location)}${freshness}</div>
    </div>
    <span style="display:inline-block;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600;white-space:nowrap;">${score}% Match</span>
  </div>
  <div style="margin-top:12px;">
    <a href="${employerUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-size:12px;font-weight:600;padding:8px 14px;border-radius:8px;margin-right:8px;">Apply on Employer Site</a>
    <a href="${studioUrl}" style="display:inline-block;background:#f8fafc;color:#0f172a;border:1px solid #cbd5e1;text-decoration:none;font-size:12px;font-weight:600;padding:8px 14px;border-radius:8px;">Open in CV Studio</a>
  </div>
</div>`;
}

function renderJobText(job: DigestJobItem, baseUrl: string, index: number): string {
  const score = normalizeScore(job.matchScore);
  const employerUrl = sanitizeUrl(job.sourceUrl, `${baseUrl}/jobs`);
  const studioUrl = studioHrefForJob(baseUrl, job);
  const posted = job.postedAgo ? ` (${job.postedAgo})` : '';
  return [
    `${index + 1}. ${job.title} — ${job.company}`,
    `   Location: ${job.location}${posted} | Match: ${score}%`,
    `   Employer URL: ${employerUrl}`,
    `   Open in CV Studio: ${studioUrl}`,
  ].join('\n');
}

function renderDigestHtml(
  subject: string,
  roleLabel: string,
  jobs: readonly DigestJobItem[],
  baseUrl: string,
): string {
  const cards = jobs.map((job) => renderJobCardHtml(job, baseUrl)).join('\n');
  const studioRoot = escapeHtml(`${baseUrl}/studio`);
  const settingsUrl = escapeHtml(`${baseUrl}/settings`);
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px 12px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;">
    <div style="font-size:12px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#1d4ed8;">JobsAutopilot Match Digest</div>
    <h1 style="margin:8px 0 6px;font-size:20px;line-height:1.3;color:#0f172a;">${escapeHtml(jobs.length.toString())} Fresh Roles for ${escapeHtml(roleLabel)}</h1>
    <p style="margin:0 0 18px;font-size:13px;line-height:1.5;color:#475569;">Direct employer ATS listings matched to your profile. Tailor your CV strictly from verified career facts before applying.</p>
    ${cards}
    <div style="margin-top:18px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      <a href="${studioRoot}" style="color:#1d4ed8;text-decoration:none;font-weight:600;">Open CV Studio</a> ·
      <a href="${settingsUrl}" style="color:#64748b;text-decoration:underline;">Manage digest cadence</a>
    </div>
  </div>
</body>
</html>`;
}

export function buildMatchDigestEmail(input: BuildMatchDigestInput = {}): BuiltDigestEmail {
  const baseUrl = (input.studioBaseUrl?.trim() || SITE_URL).replace(/\/+$/, '');
  const roleLabel = input.roleTitle?.trim() || 'Your Target Loop';
  const provided = input.jobs && input.jobs.length > 0 ? input.jobs.slice(0, 8) : null;
  const jobs = provided ?? buildDefaultJobs(input.roleTitle, baseUrl);
  const subject = `JobsAutopilot Digest: ${jobs.length} fresh ${jobs.length === 1 ? 'role' : 'roles'} for ${roleLabel}`;
  const html = renderDigestHtml(subject, roleLabel, jobs, baseUrl);
  const text = [
    subject,
    '',
    ...jobs.map((job, idx) => renderJobText(job, baseUrl, idx)),
    '',
    `CV Studio: ${baseUrl}/studio`,
    `Manage notifications: ${baseUrl}/settings`,
  ].join('\n');
  return { subject, html, text, jobCount: jobs.length };
}
