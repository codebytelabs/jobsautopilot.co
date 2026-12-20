import { parseDateRange, stripDateRangeFromLine } from './date-parser';
import type { CvContactDto, CvLanguageDto, CvSkillCategoryDto, ExtractedLink } from './types';

export const BULLET_RE = /^[•*\-–—●▪]\s+(.+)/;
export const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
export const URL_RE = /https?:\/\/[^\s)>,]+/gi;
const PHONE_RE = /(\+?\d[\d\s\-().]{6,}\d)/g;
const PROFICIENCY_RE = /^(advanced|expert|intermediate|upper intermediate|beginner|proficient|fluent|native)$/i;
const WORK_AUTH_RE = /\b(?:(?:singapore|us|u\.s\.|uk|u\.k\.|eu|australian|canadian|irish|german|dutch|swiss)\s+(?:citizen|permanent resident|pr|work authorized|work authorization|work permit)|eu\s+blue\s+card|green\s+card|employment\s+pass|ep\s+holder|s\s+pass|permanent\s+resident|citizen|work\s+visa|h-?1b|l-?1|o-?1|tn\s+visa|right\s+to\s+work|authorized\s+to\s+work|work\s+permit)\b/i;
const HEADER_LOCATION_RE = /\b(singapore|london|new york|san francisco|seattle|austin|boston|chicago|los angeles|toronto|vancouver|berlin|munich|hamburg|frankfurt|zurich|geneva|amsterdam|rotterdam|paris|dublin|stockholm|oslo|helsinki|copenhagen|madrid|barcelona|lisbon|milan|warsaw|tokyo|osaka|seoul|hong kong|bengaluru|bangalore|hyderabad|mumbai|pune|delhi|noida|gurgaon|sydney|melbourne|brisbane|auckland|dubai|abu dhabi|riyadh|doha|tel aviv|jakarta|kuala lumpur|manila|bangkok|taipei|uk|united kingdom|usa|united states|canada|germany|france|netherlands|switzerland|ireland|sweden|norway|finland|denmark|spain|italy|portugal|poland|japan|korea|india|australia|uae|malaysia|indonesia|ny|ca|tx|wa|ma)\b/i;
export const ROLE_WORD_RE = /\b(engineer|developer|architect|admin(?:istrator)?|dba|analyst|manager|lead|director|specialist|consultant|scientist|designer)\b/i;

export function dedupeStrings(items: readonly string[]): string[] {
  const seen = new Set<string>();
  return items.map((s) => s.trim()).filter((s) => {
    const k = s.toLowerCase();
    if (!s || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function extractPhone(lines: readonly string[]): string | undefined {
  for (const line of lines) {
    const range = parseDateRange(line);
    const clean = range ? stripDateRangeFromLine(line, range) : line;
    for (const m of clean.match(PHONE_RE) ?? []) {
      const d = m.replace(/\D/g, '');
      if (d.length >= 7 && d.length <= 15) return m.trim();
    }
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

export function extractWorkAuthFromLines(lines: readonly string[]): string | undefined {
  for (const line of lines) {
    const m = line.match(WORK_AUTH_RE);
    if (m?.[0]) return m[0].trim();
  }
  return undefined;
}

export function extractContact(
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

export function extractSkillCategories(lines: readonly string[]): CvSkillCategoryDto[] {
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

export function parseLanguages(lines: readonly string[]): CvLanguageDto[] {
  return lines.map((raw) => {
    const clean = raw.replace(BULLET_RE, '$1').trim();
    const m = clean.match(/^([A-Za-zÀ-ÿ\s]+?)\s*(?:[–—\-:]|\()\s*(.+?)\)?$/);
    if (m?.[1] && m[2]) return { language: m[1].trim(), proficiency: m[2].trim(), raw: clean };
    return { language: clean, raw: clean };
  }).filter((l) => l.language.length > 0);
}
