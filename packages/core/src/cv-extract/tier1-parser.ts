import { extractLeadingDateRange, parseDateRange, stripDateRangeFromLine, type ParsedDateRange } from './date-parser';
import { classifySectionHeader, extractVocabularySkills, type ClassifiedSectionKind } from './section-classifier';
import type {
  CvAwardDto, CvCertificationDto, CvContactDto, CvCustomSectionDto, CvEducationDto, CvExperienceDto,
  CvLanguageDto, CvProfileV2Dto, CvProjectDto, CvPublicationDto, CvSkillCategoryDto, ExtractedLink,
  ExtractionAuditDto, Tier0Extraction,
} from './types';

interface SectionBucket {
  kind: ClassifiedSectionKind;
  title: string;
  lines: string[];
}

const BULLET_RE = /^[•*\-–—●▪]\s+(.+)/;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const URL_RE = /https?:\/\/[^\s)>,]+/gi;
const PHONE_RE = /(\+?\d[\d\s\-().]{6,}\d)/g;
const PROFICIENCY_RE = /^(advanced|expert|intermediate|upper intermediate|beginner|proficient|fluent|native)$/i;
const DEGREE_RE = /\b(b\.?e\.?|b\.?s\.?|b\.?sc\.?|b\.?a\.?|b\.?tech|bachelor|m\.?s\.?|m\.?sc\.?|m\.?tech|mba|master|ph\.?d|doctorate|diploma|university|college|institute of technology|polytechnic)\b/i;
const WORK_AUTH_RE = /\b(?:(?:singapore|us|u\.s\.|uk|u\.k\.|eu|australian|canadian|irish|german|dutch|swiss)\s+(?:citizen|permanent resident|pr|work authorized|work authorization|work permit)|eu\s+blue\s+card|green\s+card|employment\s+pass|ep\s+holder|s\s+pass|permanent\s+resident|citizen|work\s+visa|h-?1b|l-?1|o-?1|tn\s+visa|right\s+to\s+work|authorized\s+to\s+work|work\s+permit)\b/i;
const HEADER_LOCATION_RE = /\b(singapore|london|new york|san francisco|seattle|austin|boston|chicago|los angeles|toronto|vancouver|berlin|munich|hamburg|frankfurt|zurich|geneva|amsterdam|rotterdam|paris|dublin|stockholm|oslo|helsinki|copenhagen|madrid|barcelona|lisbon|milan|warsaw|tokyo|osaka|seoul|hong kong|bengaluru|bangalore|hyderabad|mumbai|pune|delhi|noida|gurgaon|sydney|melbourne|brisbane|auckland|dubai|abu dhabi|riyadh|doha|tel aviv|jakarta|kuala lumpur|manila|bangkok|taipei|uk|united kingdom|usa|united states|canada|germany|france|netherlands|switzerland|ireland|sweden|norway|finland|denmark|spain|italy|portugal|poland|japan|korea|india|australia|uae|malaysia|indonesia|ny|ca|tx|wa|ma)\b/i;
const ROLE_WORD_RE = /\b(engineer|developer|architect|admin(?:istrator)?|dba|analyst|manager|lead|director|specialist|consultant|scientist|designer)\b/i;

function toTier0(input: Tier0Extraction | string): Tier0Extraction {
  if (typeof input !== 'string') return input;
  const lines = input.replace(/\r/g, '\n').split('\n').map((l) => l.replace(/[ ]+/g, ' ').trim()).filter(Boolean);
  const plainText = lines.join('\n');
  const rawWordCount = (plainText.match(/\S+/g) ?? []).filter((w) => w !== '-').length;
  const blocks = lines.map((text) => ({ kind: (BULLET_RE.test(text) ? 'list_item' : 'paragraph') as 'list_item' | 'paragraph', text }));
  return { sourceFormat: 'text', plainText, blocks, links: [], rawWordCount };
}

function splitSections(plainText: string): { preamble: string[]; sections: SectionBucket[] } {
  const preamble: string[] = []; const sections: SectionBucket[] = []; let current: SectionBucket | null = null;
  for (const raw of plainText.replace(/\r/g, '\n').split('\n')) {
    const line = raw.replace(/[ ]+/g, ' ').trim();
    if (!line) continue;
    const hdr = classifySectionHeader(line);
    if (hdr) { current = { kind: hdr.kind, title: hdr.normalizedTitle, lines: [] }; sections.push(current); }
    else if (current) current.lines.push(line); else preamble.push(line);
  }
  return { preamble, sections };
}
function dedupeStrings(items: readonly string[]): string[] {
  const seen = new Set<string>();
  return items.map((s) => s.trim()).filter((s) => { const k = s.toLowerCase(); if (!s || seen.has(k)) return false; seen.add(k); return true; });
}
function extractPhone(lines: readonly string[]): string | undefined {
  for (const line of lines) {
    const range = parseDateRange(line);
    const clean = range ? stripDateRangeFromLine(line, range) : line;
    for (const m of clean.match(PHONE_RE) ?? []) { const d = m.replace(/\D/g, ''); if (d.length >= 7 && d.length <= 15) return m.trim(); }
  }
  return undefined;
}
function extractLocationFromHeaderLines(lines: readonly string[]): string | undefined {
  for (const line of lines) {
    for (const seg of line.split(/\s*[|·•]\s*/).map((s) => s.trim()).filter(Boolean)) {
      if (seg.length > 64 || EMAIL_RE.test(seg) || URL_RE.test(seg) || WORK_AUTH_RE.test(seg) || /\d{6,}/.test(seg.replace(/\D/g, ''))) continue;
      if (!ROLE_WORD_RE.test(seg) && (HEADER_LOCATION_RE.test(seg) || /\b(remote|hybrid)\b/i.test(seg))) return seg;
    }
  }
  return undefined;
}
function extractWorkAuthFromLines(lines: readonly string[]): string | undefined {
  for (const line of lines) { const m = line.match(WORK_AUTH_RE); if (m?.[0]) return m[0].trim(); }
  return undefined;
}

function extractContact(
  preamble: readonly string[], contactLines: readonly string[], allLines: readonly string[], links: readonly ExtractedLink[],
): CvContactDto {
  const joined = [...contactLines, ...preamble, ...allLines].join('\n');
  const email = joined.match(EMAIL_RE)?.[0] ?? links.find((l) => l.kind === 'email')?.url.replace(/^mailto:/i, '');
  const phone = extractPhone([...contactLines, ...preamble, ...allLines]);
  let location: string | undefined;
  for (let i = 0; i < contactLines.length; i += 1) {
    const l = contactLines[i] ?? '';
    const kv = l.match(/^location\s*[:|\t]\s*(.+)$/i);
    if (kv?.[1]) { location = kv[1].trim(); break; }
    if (/^location$/i.test(l) && contactLines[i + 1]) { location = contactLines[i + 1]!.trim(); break; }
  }
  if (!location) location = extractLocationFromHeaderLines(preamble);
  const urls = dedupeStrings([...links.map((l) => l.url), ...(joined.match(URL_RE) ?? [])]).filter((u) => /^https?:\/\//i.test(u));
  const [linkedinUrl, githubUrl] = [urls.find((u) => /linkedin\.com/i.test(u)), urls.find((u) => /github\.com/i.test(u))];
  const portfolioUrl = urls.find((u) => u !== linkedinUrl && u !== githubUrl);
  const otherLinks = links.filter((l) => l.url !== linkedinUrl && l.url !== githubUrl && l.url !== portfolioUrl && l.kind !== 'email');
  return { ...(email ? { email } : {}), ...(phone ? { phone } : {}), ...(location ? { location } : {}), ...(linkedinUrl ? { linkedinUrl } : {}), ...(githubUrl ? { githubUrl } : {}), ...(portfolioUrl ? { portfolioUrl } : {}), otherLinks };
}

function extractSkillCategories(lines: readonly string[]): CvSkillCategoryDto[] {
  const categories: CvSkillCategoryDto[] = [];
  for (const line of lines) {
    const parts = line.split('\t').map((p) => p.trim()).filter(Boolean);
    let proficiency: string | undefined;
    if (parts.length > 1 && PROFICIENCY_RE.test(parts[parts.length - 1] ?? '')) proficiency = parts.pop();
    const body = parts.join(' ').replace(/\|\s*(advanced|expert|intermediate|upper intermediate|beginner|proficient)\s*$/i, (_, p: string) => {
      proficiency = proficiency ?? p;
      return '';
    });
    for (const seg of body.split('|').map((s) => s.trim()).filter(Boolean)) {
      const colonIdx = seg.indexOf(':');
      const hasCat = colonIdx > 1 && colonIdx < 36;
      const category = hasCat ? seg.slice(0, colonIdx).trim() : 'Core Skills';
      const skills = (hasCat ? seg.slice(colonIdx + 1) : seg).split(/[,;•]/)
        .map((s) => s.replace(/\s+etc\.?$/i, '').replace(/[.,]+$/, '').trim()).filter((s) => s.length >= 2);
      if (skills.length > 0) categories.push({ category, ...(proficiency ? { proficiency } : {}), skills });
    }
  }
  return categories;
}

function splitRoleAndCompany(text: string): { roleTitle: string; company: string; location: string } {
  const hasTrailingComma = /,\s*$/.test(text.trim());
  const clean = text.replace(/[,|\-–—\s]+$/, '').trim();
  const pipeParts = clean.split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean);
  if (pipeParts.length >= 2) return { roleTitle: pipeParts[0]!, company: pipeParts[1]!, location: pipeParts[2] ?? '' };
  if (!hasTrailingComma) {
    const masked = clean.replace(/\([^)]*\)/g, (m) => ' '.repeat(m.length));
    const sepMatch = /\s+(?:at|@|[-–—])\s+/i.exec(masked);
    if (sepMatch && sepMatch.index > 0) {
      const left = clean.slice(0, sepMatch.index).trim();
      const right = clean.slice(sepMatch.index + sepMatch[0].length).trim();
      const rest = right.split(/\s+(?:at|@|[-–—])\s+/i).map((s) => s.trim()).filter(Boolean);
      if (left && rest[0]) return { roleTitle: left, company: rest[0], location: rest[1] ?? '' };
    }
  }
  return { roleTitle: clean, company: '', location: '' };
}

function extractLocationSuffix(companyLine: string): { company: string; location: string } {
  const clean = companyLine.trim();
  const pipe = clean.split(/\s*\|\s*/);
  if (pipe.length >= 2) return { company: pipe[0]!.trim(), location: pipe.slice(1).join(', ').trim() };
  const lastComma = clean.lastIndexOf(',');
  const tail = lastComma > 4 ? clean.slice(lastComma + 1).trim() : '';
  if (tail && !/\b(inc|ltd|llc|pte|gmbh|ag|corp|co\.|sdn bhd|plc)\b/i.test(tail) && tail.length <= 36) {
    return { company: clean.slice(0, lastComma).trim(), location: tail };
  }
  return { company: clean, location: '' };
}

function buildExpFromRange(
  id: string, stripped: string, range: ParsedDateRange, pendingHeader: string | null,
): CvExperienceDto {
  const split = splitRoleAndCompany(stripped);
  let roleTitle = split.roleTitle;
  let company = split.company;
  let location = split.location;
  if (!company && pendingHeader) {
    const prev = extractLocationSuffix(pendingHeader);
    company = prev.company;
    location = location || prev.location;
  } else if (pendingHeader && ROLE_WORD_RE.test(pendingHeader) && !ROLE_WORD_RE.test(stripped)) {
    const comp = extractLocationSuffix(stripped);
    roleTitle = pendingHeader;
    company = comp.company;
    location = comp.location;
  }
  return {
    id, roleTitle, company, period: range.raw, startDate: range.startDate,
    endDate: range.endDate, isCurrent: range.isCurrent, location, bullets: [],
  };
}

function parseExperienceLines(lines: readonly string[]): CvExperienceDto[] {
  const out: CvExperienceDto[] = [];
  let current: CvExperienceDto | null = null;
  let awaitingCompany = false;
  let pendingHeader: string | null = null;
  for (const line of lines) {
    const bullet = line.match(BULLET_RE);
    if (bullet?.[1]) {
      if (current) current.bullets.push(bullet[1].trim());
      awaitingCompany = false; pendingHeader = null; continue;
    }
    const lead = extractLeadingDateRange(line);
    const range = lead ? lead.range : parseDateRange(line);
    if (range) {
      const rest = lead ? lead.rest : stripDateRangeFromLine(line, range);
      current = buildExpFromRange(`exp-${out.length + 1}`, rest, range, lead ? null : pendingHeader);
      out.push(current); awaitingCompany = !current.company; pendingHeader = null; continue;
    }
    if (awaitingCompany && current && line.length <= 120) {
      const compLoc = extractLocationSuffix(line);
      current.company = compLoc.company;
      if (compLoc.location && !current.location) current.location = compLoc.location;
      awaitingCompany = false; continue;
    }
    if (current && current.bullets.length > 0 && line.length > 45 && !pendingHeader) { current.bullets.push(line); continue; }
    pendingHeader = line;
  }
  return out;
}

function parseEduAndCerts(
  lines: readonly string[], mode: 'education' | 'certifications' | 'education_and_certifications',
): { education: CvEducationDto[]; certifications: CvCertificationDto[] } {
  const education: CvEducationDto[] = [];
  const certifications: CvCertificationDto[] = [];
  let pendingDate: ParsedDateRange | null = null;
  let pendingTitle: string | null = null;
  const pushEntry = (title: string, org: string, range: ParsedDateRange | null): void => {
    const isEdu = mode === 'education' || (mode === 'education_and_certifications' && DEGREE_RE.test(`${title} ${org}`));
    if (isEdu) education.push({ id: `edu-${education.length + 1}`, degree: title, institution: org, ...(range ? { period: range.raw, startDate: range.startDate, endDate: range.endDate } : {}) });
    else certifications.push({ id: `cert-${certifications.length + 1}`, name: title, ...(org ? { issuer: org } : {}), ...(range ? { date: range.raw } : {}) });
  };
  for (const raw of lines) {
    const clean = raw.replace(BULLET_RE, '$1').trim();
    const lead = extractLeadingDateRange(clean);
    const body = lead ? lead.rest : clean;
    const range = lead ? lead.range : parseDateRange(clean);
    if (!body && range) { pendingDate = range; continue; }
    const parts = body.split(/\s*\|\s*|\t+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) { pushEntry(parts[0]!, parts.slice(1).join(' | '), range ?? pendingDate); pendingDate = null; pendingTitle = null; }
    else if (pendingTitle) { pushEntry(pendingTitle, body, range ?? pendingDate); pendingDate = null; pendingTitle = null; }
    else { pendingTitle = body; if (range) pendingDate = range; }
  }
  if (pendingTitle) pushEntry(pendingTitle, '', pendingDate);
  return { education, certifications };
}

function parseLanguages(lines: readonly string[]): CvLanguageDto[] {
  return lines.map((raw) => {
    const clean = raw.replace(BULLET_RE, '$1').trim();
    const m = clean.match(/^([A-Za-zÀ-ÿ\s]+?)\s*(?:[–—\-:]|\()\s*(.+?)\)?$/);
    if (m?.[1] && m[2]) return { language: m[1].trim(), proficiency: m[2].trim(), raw: clean };
    return { language: clean, raw: clean };
  }).filter((l) => l.language.length > 0);
}

function computeAudit(tier0: Tier0Extraction, profile: Omit<CvProfileV2Dto, 'extractionAudit'>, unmappedBlocks: string[]): ExtractionAuditDto {
  const tokenize = (s: string): string[] => (s.toLowerCase().match(/[a-z0-9]+/g) ?? []);
  const rawTokens = tokenize(tier0.plainText);
  const mappedParts = [
    profile.identity.fullName, profile.identity.headline, profile.identity.location, profile.identity.workAuthorization ?? '',
    profile.contact.email ?? '', profile.contact.phone ?? '', profile.contact.location ?? '',
    profile.contact.linkedinUrl ?? '', profile.contact.githubUrl ?? '', profile.contact.portfolioUrl ?? '', profile.summary,
    ...profile.skillCategories.flatMap((c) => [c.category, c.proficiency ?? '', ...c.skills]),
    ...profile.experiences.flatMap((e) => [e.roleTitle, e.company, e.period, e.location, ...e.bullets]),
    ...profile.education.flatMap((ed) => [ed.degree, ed.institution, ed.period ?? '']),
    ...profile.certifications.flatMap((c) => [c.name, c.issuer ?? '', c.date ?? '']),
    ...profile.projects.flatMap((p) => [p.name, p.description ?? '', ...p.bullets]),
    ...profile.awards.flatMap((a) => [a.title, a.issuer ?? '']),
    ...profile.languages.map((l) => l.raw), ...profile.publications.map((p) => p.title),
    ...profile.customSections.flatMap((s) => [s.title, ...s.items]),
  ].join(' ');
  const mappedCounts = new Map<string, number>();
  for (const tok of tokenize(mappedParts)) mappedCounts.set(tok, (mappedCounts.get(tok) ?? 0) + 1);
  let covered = 0;
  for (const tok of rawTokens) {
    const left = mappedCounts.get(tok) ?? 0;
    if (left > 0) { covered += 1; mappedCounts.set(tok, left - 1); }
  }
  const mappedWordCount = tier0.rawWordCount > 0 ? Math.min(tier0.rawWordCount, covered) : 0;
  const coverageRatio = tier0.rawWordCount > 0 ? Math.min(1, Math.round((mappedWordCount / tier0.rawWordCount) * 1000) / 1000) : 0;
  const warnings: string[] = [];
  if (profile.experiences.length === 0) warnings.push('No experience entries detected.');
  if (coverageRatio < 0.7) warnings.push('Low text coverage ratio during deterministic extraction.');
  return { rawWordCount: tier0.rawWordCount, mappedWordCount, coverageRatio, unmappedBlocks, warnings };
}

function inferHeadlineAndSummary(
  preamble: readonly string[], summaryLines: readonly string[], fullName: string, location: string | undefined, experiences: readonly CvExperienceDto[],
): { headline: string; summary: string } {
  const cleanPre = preamble.filter((l) => l !== fullName && l !== location && !EMAIL_RE.test(l) && !URL_RE.test(l) && !BULLET_RE.test(l));
  const summary = summaryLines.length > 0 ? summaryLines.map((l) => l.replace(BULLET_RE, '$1')).join(' ') : cleanPre.find((l) => l.length >= 45) ?? '';
  const shortTitle = cleanPre.find((l) => l.length <= 95 && l !== summary && !/^\+?\d[\d\s\-()]+$/.test(l));
  let headline = shortTitle ?? '';
  if (!headline && summary) {
    const m = summary.match(/^(.{4,90}?)\s+(?:with\s+\d+\+?\s+years|specializing|\||—)/i);
    if (m?.[1]) headline = m[1].trim();
  }
  return { headline: headline || experiences[0]?.roleTitle || '', summary };
}

export function parseCvTier1(input: Tier0Extraction | string, fileName: string): CvProfileV2Dto {
  const tier0 = toTier0(input);
  const { preamble, sections } = splitSections(tier0.plainText);
  const allLines = tier0.plainText.split('\n').map((l) => l.trim()).filter(Boolean);
  const byKind = (k: ClassifiedSectionKind): string[] => sections.filter((s) => s.kind === k).flatMap((s) => s.lines);
  const fullName = preamble.find((l) => !EMAIL_RE.test(l) && !URL_RE.test(l) && !parseDateRange(l) && l.split(/\s+/).length <= 6 && l.length <= 55)
    ?? (fileName.replace(/\.(pdf|docx|rtf|txt|md)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Candidate');
  const contact = extractContact(preamble, byKind('contact'), allLines, tier0.links);
  const skillCategories = extractSkillCategories(byKind('skills'));
  let experiences = parseExperienceLines(byKind('experience'));
  const preambleBullets = preamble.map((l) => l.match(BULLET_RE)?.[1]).filter((b): b is string => Boolean(b));
  const { headline, summary } = inferHeadlineAndSummary(preamble, byKind('summary'), fullName, contact.location, experiences);
  if (experiences.length === 0 && preambleBullets.length > 0) {
    experiences = [{ id: 'exp-1', roleTitle: headline, company: '', period: '', location: contact.location ?? '', bullets: preambleBullets }];
  }
  const eduComb = parseEduAndCerts(byKind('education_and_certifications'), 'education_and_certifications');
  const eduOnly = parseEduAndCerts(byKind('education'), 'education');
  const certOnly = parseEduAndCerts(byKind('certifications'), 'certifications');
  const customSections: CvCustomSectionDto[] = sections.filter((s) => s.kind === 'additional' || s.kind === 'unknown')
    .map((s) => ({ title: s.title, items: s.lines.map((l) => l.replace(BULLET_RE, '$1').trim()) }));
  const workAuth = extractWorkAuthFromLines([...preamble, ...byKind('contact'), ...byKind('additional'), summary]);
  const skills = dedupeStrings([...skillCategories.flatMap((c) => c.skills), ...extractVocabularySkills(tier0.plainText)]);
  const partial: Omit<CvProfileV2Dto, 'extractionAudit'> = {
    identity: { fullName, headline, location: contact.location ?? '', ...(workAuth ? { workAuthorization: workAuth } : {}) },
    contact, summary, skillCategories, skills, experiences,
    education: [...eduComb.education, ...eduOnly.education],
    certifications: [...eduComb.certifications, ...certOnly.certifications],
    projects: byKind('projects').map((p, i): CvProjectDto => ({ id: `proj-${i + 1}`, name: p.replace(BULLET_RE, '$1'), bullets: [] })),
    awards: byKind('awards').map((a, i): CvAwardDto => ({ id: `award-${i + 1}`, title: a.replace(BULLET_RE, '$1') })),
    languages: parseLanguages(byKind('languages')),
    publications: byKind('publications').map((p, i): CvPublicationDto => ({ id: `pub-${i + 1}`, title: p.replace(BULLET_RE, '$1') })),
    customSections, sourceFileName: fileName, updatedAt: new Date().toISOString(),
  };
  return { ...partial, extractionAudit: computeAudit(tier0, partial, []) };
}
