export interface GlobalMacroRegion {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly sampleCountries: readonly string[];
}

export interface SupportedCurrency {
  readonly code: string;
  readonly symbol: string;
  readonly label: string;
}

export interface GlobalLocationOption {
  readonly code: string;
  readonly label: string;
  readonly kind: 'macro' | 'country' | 'city';
  readonly countryCode?: string;
  readonly searchTerms?: string;
}

export const GLOBAL_MACRO_REGIONS: readonly GlobalMacroRegion[] = [
  { id: 'WORLDWIDE_REMOTE', code: 'WORLDWIDE_REMOTE', label: 'Worldwide / Anywhere Remote', sampleCountries: ['Remote', 'Worldwide'] },
  { id: 'NORTH_AMERICA', code: 'NORTH_AMERICA', label: 'North America (US, Canada, Mexico)', sampleCountries: ['US', 'CA', 'MX'] },
  { id: 'LATAM', code: 'LATAM', label: 'Latin America (Brazil, Argentina, Colombia, Chile...)', sampleCountries: ['BR', 'AR', 'CO', 'CL'] },
  { id: 'UK_IRELAND', code: 'UK_IRELAND', label: 'UK & Ireland', sampleCountries: ['GB', 'IE'] },
  { id: 'EUROPE_EEA', code: 'EUROPE_EEA', label: 'Europe / EEA & Switzerland (30+ countries)', sampleCountries: ['DE', 'NL', 'FR', 'PL', 'SE', 'CH'] },
  { id: 'MENA_GCC', code: 'MENA_GCC', label: 'Middle East & GCC (UAE, Saudi, Qatar, Egypt...)', sampleCountries: ['AE', 'SA', 'QA', 'EG'] },
  { id: 'AFRICA', code: 'AFRICA', label: 'Africa (South Africa, Nigeria, Kenya, Remote...)', sampleCountries: ['ZA', 'NG', 'KE', 'GH'] },
  { id: 'SOUTH_SE_ASIA', code: 'SOUTH_SE_ASIA', label: 'India, Singapore & Southeast Asia', sampleCountries: ['IN', 'SG', 'ID', 'MY', 'VN', 'PH'] },
  { id: 'EAST_ASIA', code: 'EAST_ASIA', label: 'East Asia (Japan, South Korea, Taiwan, HK)', sampleCountries: ['JP', 'KR', 'TW', 'HK'] },
  { id: 'OCEANIA', code: 'OCEANIA', label: 'Australia & New Zealand', sampleCountries: ['AU', 'NZ'] },
] as const;

export const ALL_ISO_COUNTRY_CODES: readonly string[] = [
  'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AW', 'AX', 'AZ',
  'BA', 'BB', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ', 'BR', 'BS', 'BT', 'BV', 'BW', 'BY', 'BZ',
  'CA', 'CC', 'CD', 'CF', 'CG', 'CH', 'CI', 'CK', 'CL', 'CM', 'CN', 'CO', 'CR', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ',
  'DE', 'DJ', 'DK', 'DM', 'DO', 'DZ', 'EC', 'EE', 'EG', 'EH', 'ER', 'ES', 'ET',
  'FI', 'FJ', 'FK', 'FM', 'FO', 'FR',
  'GA', 'GB', 'GD', 'GE', 'GF', 'GG', 'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GS', 'GT', 'GU', 'GW', 'GY',
  'HK', 'HM', 'HN', 'HR', 'HT', 'HU', 'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ', 'IR', 'IS', 'IT',
  'JE', 'JM', 'JO', 'JP', 'KE', 'KG', 'KH', 'KI', 'KM', 'KN', 'KP', 'KR', 'KW', 'KY', 'KZ',
  'LA', 'LB', 'LC', 'LI', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY',
  'MA', 'MC', 'MD', 'ME', 'MF', 'MG', 'MH', 'MK', 'ML', 'MM', 'MN', 'MO', 'MP', 'MQ', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ',
  'NA', 'NC', 'NE', 'NF', 'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NU', 'NZ', 'OM',
  'PA', 'PE', 'PF', 'PG', 'PH', 'PK', 'PL', 'PM', 'PN', 'PR', 'PS', 'PT', 'PW', 'PY', 'QA',
  'RE', 'RO', 'RS', 'RU', 'RW',
  'SA', 'SB', 'SC', 'SD', 'SE', 'SG', 'SH', 'SI', 'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS', 'ST', 'SV', 'SX', 'SY', 'SZ',
  'TC', 'TD', 'TF', 'TG', 'TH', 'TJ', 'TK', 'TL', 'TM', 'TN', 'TO', 'TR', 'TT', 'TV', 'TW', 'TZ',
  'UA', 'UG', 'UM', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VG', 'VI', 'VN', 'VU',
  'WF', 'WS', 'YE', 'YT', 'ZA', 'ZM', 'ZW',
] as const;

export const SUPPORTED_CURRENCIES: readonly SupportedCurrency[] = [
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'British Pound' },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar' },
  { code: 'NZD', symbol: 'NZ$', label: 'New Zealand Dollar' },
  { code: 'SGD', symbol: 'S$', label: 'Singapore Dollar' },
  { code: 'CHF', symbol: 'CHF', label: 'Swiss Franc' },
  { code: 'SEK', symbol: 'kr', label: 'Swedish Krona' },
  { code: 'NOK', symbol: 'kr', label: 'Norwegian Krone' },
  { code: 'DKK', symbol: 'kr', label: 'Danish Krone' },
  { code: 'PLN', symbol: 'zł', label: 'Polish Zloty' },
  { code: 'CZK', symbol: 'Kč', label: 'Czech Koruna' },
  { code: 'RON', symbol: 'lei', label: 'Romanian Leu' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee' },
  { code: 'AED', symbol: 'AED', label: 'UAE Dirham' },
  { code: 'SAR', symbol: 'SAR', label: 'Saudi Riyal' },
  { code: 'QAR', symbol: 'QAR', label: 'Qatari Riyal' },
  { code: 'ILS', symbol: '₪', label: 'Israeli Shekel' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen' },
  { code: 'KRW', symbol: '₩', label: 'South Korean Won' },
  { code: 'HKD', symbol: 'HK$', label: 'Hong Kong Dollar' },
  { code: 'TWD', symbol: 'NT$', label: 'New Taiwan Dollar' },
  { code: 'CNY', symbol: '¥', label: 'Chinese Yuan' },
  { code: 'BRL', symbol: 'R$', label: 'Brazilian Real' },
  { code: 'MXN', symbol: 'MX$', label: 'Mexican Peso' },
  { code: 'ARS', symbol: 'ARS', label: 'Argentine Peso' },
  { code: 'COP', symbol: 'COP', label: 'Colombian Peso' },
  { code: 'CLP', symbol: 'CLP', label: 'Chilean Peso' },
  { code: 'ZAR', symbol: 'R', label: 'South African Rand' },
  { code: 'NGN', symbol: '₦', label: 'Nigerian Naira' },
  { code: 'KES', symbol: 'KES', label: 'Kenyan Shilling' },
  { code: 'EGP', symbol: 'EGP', label: 'Egyptian Pound' },
  { code: 'PHP', symbol: '₱', label: 'Philippine Peso' },
  { code: 'IDR', symbol: 'Rp', label: 'Indonesian Rupiah' },
  { code: 'MYR', symbol: 'RM', label: 'Malaysian Ringgit' },
  { code: 'THB', symbol: '฿', label: 'Thai Baht' },
  { code: 'VND', symbol: '₫', label: 'Vietnamese Dong' },
] as const;

const TECH_HUB_CITIES: readonly GlobalLocationOption[] = [
  { code: 'San Francisco, US', label: 'San Francisco, United States', kind: 'city', countryCode: 'US', searchTerms: 'sf bay area silicon valley' },
  { code: 'New York, US', label: 'New York, United States', kind: 'city', countryCode: 'US', searchTerms: 'nyc manhattan' },
  { code: 'Toronto, CA', label: 'Toronto, Canada', kind: 'city', countryCode: 'CA', searchTerms: 'ontario' },
  { code: 'Mexico City, MX', label: 'Mexico City, Mexico', kind: 'city', countryCode: 'MX', searchTerms: 'cdmx' },
  { code: 'São Paulo, BR', label: 'São Paulo, Brazil', kind: 'city', countryCode: 'BR', searchTerms: 'sao paulo brasil' },
  { code: 'Buenos Aires, AR', label: 'Buenos Aires, Argentina', kind: 'city', countryCode: 'AR' },
  { code: 'London, GB', label: 'London, United Kingdom', kind: 'city', countryCode: 'GB', searchTerms: 'uk england' },
  { code: 'Dublin, IE', label: 'Dublin, Ireland', kind: 'city', countryCode: 'IE' },
  { code: 'Berlin, DE', label: 'Berlin, Germany', kind: 'city', countryCode: 'DE', searchTerms: 'deutschland' },
  { code: 'Paris, FR', label: 'Paris, France', kind: 'city', countryCode: 'FR' },
  { code: 'Amsterdam, NL', label: 'Amsterdam, Netherlands', kind: 'city', countryCode: 'NL', searchTerms: 'holland' },
  { code: 'Zurich, CH', label: 'Zurich, Switzerland', kind: 'city', countryCode: 'CH', searchTerms: 'zürich' },
  { code: 'Stockholm, SE', label: 'Stockholm, Sweden', kind: 'city', countryCode: 'SE' },
  { code: 'Warsaw, PL', label: 'Warsaw, Poland', kind: 'city', countryCode: 'PL', searchTerms: 'warszawa' },
  { code: 'Dubai, AE', label: 'Dubai, United Arab Emirates', kind: 'city', countryCode: 'AE', searchTerms: 'uae' },
  { code: 'Riyadh, SA', label: 'Riyadh, Saudi Arabia', kind: 'city', countryCode: 'SA', searchTerms: 'ksa' },
  { code: 'Cairo, EG', label: 'Cairo, Egypt', kind: 'city', countryCode: 'EG' },
  { code: 'Lagos, NG', label: 'Lagos, Nigeria', kind: 'city', countryCode: 'NG' },
  { code: 'Nairobi, KE', label: 'Nairobi, Kenya', kind: 'city', countryCode: 'KE' },
  { code: 'Bengaluru, IN', label: 'Bengaluru, India', kind: 'city', countryCode: 'IN', searchTerms: 'bangalore' },
  { code: 'Singapore, SG', label: 'Singapore', kind: 'city', countryCode: 'SG' },
  { code: 'Jakarta, ID', label: 'Jakarta, Indonesia', kind: 'city', countryCode: 'ID' },
  { code: 'Tokyo, JP', label: 'Tokyo, Japan', kind: 'city', countryCode: 'JP' },
  { code: 'Seoul, KR', label: 'Seoul, South Korea', kind: 'city', countryCode: 'KR' },
  { code: 'Sydney, AU', label: 'Sydney, Australia', kind: 'city', countryCode: 'AU' },
];

const COUNTRY_ALIASES: Record<string, string> = {
  UK: 'GB',
  UAE: 'AE',
  USA: 'US',
};

let regionDisplayNames: Intl.DisplayNames | null = null;

function getRegionDisplayNames(): Intl.DisplayNames | null {
  if (regionDisplayNames) return regionDisplayNames;
  if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
    regionDisplayNames = new Intl.DisplayNames(['en'], { type: 'region' });
  }
  return regionDisplayNames;
}

function normalizeSearchText(value: string): string {
  return value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function resolveIsoCountryName(isoCode: string): string {
  const clean = isoCode.trim().toUpperCase();
  if (!clean) return isoCode;
  const normalized = COUNTRY_ALIASES[clean] ?? clean;
  try {
    const resolved = getRegionDisplayNames()?.of(normalized);
    return resolved && resolved !== normalized ? resolved : clean;
  } catch {
    return clean;
  }
}

function buildCountryOptions(): GlobalLocationOption[] {
  return ALL_ISO_COUNTRY_CODES.map((code) => {
    const name = resolveIsoCountryName(code);
    const alias = code === 'GB' ? 'UK Britain' : code === 'AE' ? 'UAE' : code === 'US' ? 'USA America' : '';
    return {
      code,
      label: name,
      kind: 'country',
      countryCode: code,
      searchTerms: `${code} ${name} ${alias}`.trim(),
    };
  });
}

function buildMacroOptions(): GlobalLocationOption[] {
  return GLOBAL_MACRO_REGIONS.map((region) => ({
    code: region.code,
    label: region.label,
    kind: 'macro',
    searchTerms: `${region.code} ${region.label} ${region.sampleCountries.join(' ')}`,
  }));
}

function matchesQuery(option: GlobalLocationOption, q: string): boolean {
  const haystack = normalizeSearchText(`${option.code} ${option.label} ${option.searchTerms ?? ''}`);
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}

function matchRank(option: GlobalLocationOption, q: string): number {
  const code = normalizeSearchText(option.code);
  const label = normalizeSearchText(option.label);
  if (code === q || label === q) return 0;
  if (label.startsWith(q) || code.startsWith(q)) return 1;
  return option.kind === 'macro' ? 2 : option.kind === 'country' ? 3 : 4;
}

export function searchGlobalLocations(query: string): GlobalLocationOption[] {
  const macros = buildMacroOptions();
  const q = normalizeSearchText(query);
  if (!q) {
    return [...macros, ...TECH_HUB_CITIES.slice(0, 12)];
  }
  const allOptions = [...macros, ...TECH_HUB_CITIES, ...buildCountryOptions()];
  return allOptions
    .filter((opt) => matchesQuery(opt, q))
    .sort((a, b) => matchRank(a, q) - matchRank(b, q))
    .slice(0, 30);
}

/** Format an annual salary floor (e.g., 150000 in EUR -> "€150k+"). */
export function formatSalaryFloor(amount: number, currencyCode = 'USD'): string {
  const roundedK = Math.max(0, Math.round(amount / 1000));
  const code = currencyCode.trim().toUpperCase();
  const match = SUPPORTED_CURRENCIES.find((item) => item.code === code);
  const symbol = match?.symbol ?? code;
  const separator = /^[A-Za-z]+$/.test(symbol) ? ' ' : '';
  return `${symbol}${separator}${roundedK}k+`;
}
