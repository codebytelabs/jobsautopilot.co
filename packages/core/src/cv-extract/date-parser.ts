export interface ParsedDateRange {
  raw: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  matchStart: number;
  matchEnd: number;
}

const MONTH_MAP: Readonly<Record<string, string>> = {
  jan: '01', january: '01', janv: '01', janvier: '01', januar: '01', enero: '01', ene: '01',
  feb: '02', february: '02', fev: '02', fevr: '02', fevrier: '02', februar: '02', febrero: '02',
  mar: '03', march: '03', marz: '03', maerz: '03', mars: '03', marzo: '03',
  apr: '04', april: '04', avr: '04', avril: '04', abr: '04', abril: '04',
  may: '05', mai: '05', mayo: '05',
  jun: '06', june: '06', juin: '06', juni: '06', junio: '06',
  jul: '07', july: '07', juil: '07', juillet: '07', juli: '07', julio: '07',
  aug: '08', august: '08', aout: '08', ago: '08', agosto: '08',
  sep: '09', sept: '09', september: '09', septembre: '09', septiembre: '09',
  oct: '10', october: '10', okt: '10', oktober: '10', octobre: '10', octubre: '10',
  nov: '11', november: '11', novembre: '11', noviembre: '11',
  dec: '12', december: '12', dez: '12', dezember: '12', decembre: '12', dic: '12', diciembre: '12',
};

const PRESENT_RE = /^(?:present|current(?:ly)?|now|ongoing|today|to\s+date|heute|aktuell|laufend|actuel(?:lement)?|a\s+ce\s+jour|presente|actual(?:idad)?|heden|nu)$/i;

const MONTH_WORDS = Object.keys(MONTH_MAP).join('|');
const SINGLE_DATE_PART =
  `(?:(?:19|20)\\d{2}[-/](?:0?[1-9]|1[0-2])`
  + `|(?:0?[1-9]|1[0-2])[/.\\-](?:19|20)\\d{2}`
  + `|(?:${MONTH_WORDS})\\.?[ ,]+(?:19|20)\\d{2}`
  + `|(?:19|20)\\d{2})`;

const PRESENT_PART = `(?:present|current(?:ly)?|now|ongoing|today|to\\s+date|heute|aktuell|laufend|actuel(?:lement)?|à\\s+ce\\s+jour|a\\s+ce\\s+jour|présent|presente|actual(?:idad)?|heden|nu)`;
const SEP_PART = `(?:\\s*(?:[-–—~]|\\bto\\b|\\buntil\\b|\\bbis\\b|\\bau\\b|\\bà\\b)\\s*)`;

const RANGE_RE = new RegExp(
  `(?<![0-9+])(${SINGLE_DATE_PART})${SEP_PART}(${SINGLE_DATE_PART}|${PRESENT_PART})(?![0-9])`,
  'i',
);

function foldAccents(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizeDateToken(token: string): { iso: string; isCurrent: boolean } {
  const clean = foldAccents(token.trim()).replace(/\.+/g, ' ').replace(/\s+/g, ' ').trim();
  if (PRESENT_RE.test(clean)) return { iso: 'Present', isCurrent: true };

  const ym = clean.match(/^((?:19|20)\d{2})[-/](0?[1-9]|1[0-2])$/);
  if (ym?.[1] && ym[2]) return { iso: `${ym[1]}-${ym[2].padStart(2, '0')}`, isCurrent: false };

  const my = clean.match(/^(0?[1-9]|1[0-2])[/.-\s]((?:19|20)\d{2})$/);
  if (my?.[1] && my[2]) return { iso: `${my[2]}-${my[1].padStart(2, '0')}`, isCurrent: false };

  const mWord = clean.match(/^([a-z]+)[,\s]+((?:19|20)\d{2})$/i);
  if (mWord?.[1] && mWord[2]) {
    const mm = MONTH_MAP[mWord[1].toLowerCase()];
    if (mm) return { iso: `${mWord[2]}-${mm}`, isCurrent: false };
  }

  const yr = clean.match(/^((?:19|20)\d{2})$/);
  if (yr?.[1]) return { iso: yr[1], isCurrent: false };
  return { iso: token.trim(), isCurrent: false };
}

export function parseDateRange(input: string): ParsedDateRange | null {
  const folded = foldAccents(input);
  const match = RANGE_RE.exec(folded);
  if (!match?.[1] || !match[2]) return null;
  const idx = match.index;
  const raw = input.slice(idx, idx + match[0].length).trim();
  const start = normalizeDateToken(match[1]);
  const end = normalizeDateToken(match[2]);
  return {
    raw,
    startDate: start.iso,
    endDate: end.iso,
    isCurrent: end.isCurrent,
    matchStart: idx,
    matchEnd: idx + match[0].length,
  };
}

export function extractLeadingDateRange(line: string): { range: ParsedDateRange; rest: string } | null {
  const trimmed = line.trim();
  const parsed = parseDateRange(trimmed);
  if (!parsed) return null;
  const prefix = trimmed.slice(0, parsed.matchStart).replace(/[([{\s]+$/g, '');
  if (prefix.length > 3) return null;
  const rest = trimmed.slice(parsed.matchEnd).replace(/^[\s)\]},:|\-–—]+/, '').trim();
  return { range: parsed, rest };
}

export function stripDateRangeFromLine(line: string, parsed: ParsedDateRange): string {
  const before = line.slice(0, parsed.matchStart);
  const after = line.slice(parsed.matchEnd);
  return `${before} ${after}`
    .replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
