import type { CvSectionKind } from './types';

export type ClassifiedSectionKind = CvSectionKind | 'education_and_certifications';

export interface SectionHeaderMatch {
  kind: ClassifiedSectionKind;
  normalizedTitle: string;
}

const SECTION_ALIASES: ReadonlyArray<readonly [ClassifiedSectionKind, readonly string[]]> = [
  ['education_and_certifications', [
    'education & certifications', 'education and certifications', 'education / certifications',
    'academic & certifications', 'qualifications & certifications', 'degrees & certifications',
    'ausbildung & zertifikate', 'formation et certifications',
  ]],
  ['contact', [
    'contact', 'contact info', 'contact information', 'contact details', 'personal details',
    'personal info', 'personal information', 'reach me', 'kontakt', 'kontaktdaten',
    'coordonnees', 'contacto', 'datos personales', 'dati personali',
  ]],
  ['summary', [
    'summary', 'professional summary', 'executive summary', 'career summary', 'profile',
    'professional profile', 'career profile', 'personal profile', 'about', 'about me',
    'objective', 'career objective', 'overview', 'profil', 'kurzprofil', 'uber mich',
    'zusammenfassung', 'resume', 'a propos', 'resumen', 'perfil', 'perfil profesional',
  ]],
  ['experience', [
    'experience', 'work experience', 'professional experience', 'employment', 'employment history',
    'work history', 'career history', 'career', 'relevant experience', 'positions held',
    'professional background', 'career progression', 'berufserfahrung', 'erfahrung',
    'werdegang', 'experience professionnelle', 'parcours professionnel', 'experiencia',
    'experiencia laboral', 'experiencia profesional', 'esperienza', 'esperienza lavorativa',
  ]],
  ['skills', [
    'skills', 'technical skills', 'core skills', 'key skills', 'competencies', 'core competencies',
    'areas of expertise', 'expertise', 'technologies', 'tech stack', 'technical stack',
    'tools & technologies', 'tools and technologies', 'tools', 'capabilities', 'proficiencies',
    'fachkenntnisse', 'kenntnisse', 'kompetenzen', 'fahigkeiten', 'competences',
    'competences techniques', 'habilidades', 'competencias', 'competenze',
  ]],
  ['education', [
    'education', 'academic background', 'academic', 'qualifications', 'academic qualifications',
    'education & training', 'education and training', 'degrees', 'schooling', 'ausbildung',
    'studium', 'bildung', 'schulbildung', 'formation', 'etudes', 'educacion', 'formacion',
    'istruzione', 'formazione',
  ]],
  ['certifications', [
    'certifications', 'certificates', 'licenses', 'licenses & certifications',
    'certifications & licenses', 'professional certifications', 'accreditations',
    'training & certifications', 'courses & certifications', 'credentials', 'zertifikate',
    'zertifizierungen', 'weiterbildung', 'certifications et formations', 'certificaciones',
    'certificazioni',
  ]],
  ['projects', [
    'projects', 'key projects', 'selected projects', 'notable projects', 'personal projects',
    'key initiatives', 'initiatives', 'portfolio', 'projekte', 'projets', 'proyectos', 'progetti',
  ]],
  ['awards', [
    'awards', 'honors', 'honours', 'awards & honors', 'honors & awards', 'achievements',
    'key achievements', 'recognition', 'auszeichnungen', 'preise', 'prix', 'distinctions', 'premios',
  ]],
  ['languages', [
    'languages', 'language skills', 'language proficiency', 'sprachen', 'sprachkenntnisse',
    'langues', 'idiomas', 'lingue',
  ]],
  ['publications', [
    'publications', 'selected publications', 'papers', 'research', 'research & publications',
    'patents', 'publikationen', 'veroffentlichungen', 'publicaciones', 'pubblicazioni',
  ]],
  ['additional', [
    'additional information', 'additional info', 'additional', 'other information',
    'interests', 'hobbies', 'volunteering', 'community', 'references', 'miscellaneous',
    'sonstiges', 'weitere informationen', 'informations complementaires', 'informacion adicional',
  ]],
];

const ALIAS_LOOKUP: ReadonlyMap<string, ClassifiedSectionKind> = (() => {
  const map = new Map<string, ClassifiedSectionKind>();
  for (const [kind, list] of SECTION_ALIASES) {
    for (const alias of list) map.set(alias, kind);
  }
  return map;
})();

function normalizeHeaderCandidate(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^[\s•*\-–—|·:]+|[\s:|\-–—]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function classifySectionHeader(line: string): SectionHeaderMatch | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 64) return null;
  if (/^[-•*]\s+/.test(trimmed)) return null;
  const normalized = normalizeHeaderCandidate(trimmed);
  const direct = ALIAS_LOOKUP.get(normalized);
  if (direct) return { kind: direct, normalizedTitle: trimmed.replace(/[:\s]+$/, '') };
  return null;
}

export const SKILL_VOCAB: ReadonlyArray<readonly [string, RegExp]> = [
  ['Azure', /\b(?:microsoft\s+)?azure\b/i],
  ['Azure SQL DB', /\bazure\s*sql\s*(?:db|database)\b/i],
  ['Azure SQL Managed Instance', /\bazure\s*sql\s*managed\s*instance\b|\bazuresql\s*mi\b/i],
  ['Microsoft SQL Server', /\bmicrosoft\s+sql\s+server\b/i],
  ['MSSQL', /\bmssql\b|\bsql\s+server\b/i],
  ['Oracle', /\boracle\b/i],
  ['Sybase ASE', /\bsybase(?:\s+ase)?\b/i],
  ['PostgreSQL', /\bpostgres(?:ql)?\b/i],
  ['MySQL', /\bmysql\b/i],
  ['SQL', /\bsql\b/i],
  ['SSMS', /\bssms\b/i],
  ['ADS', /\bads\b/],
  ['DMS', /\bdms\b|\bdatabase migration service\b/i],
  ['SSMA', /\bssma\b/i],
  ['DMA', /\bdma\b/],
  ['PowerShell', /\bpowershell\b/i],
  ['Azure CLI', /\baz\s*cli\b|\bazure\s+cli\b/i],
  ['Azure Data Factory', /\bazure\s+data\s+factory\b|\badf\b/i],
  ['Azure DevOps', /\bazure\s+devops\b/i],
  ['DevOps', /\bdevops\b/i],
  ['CI/CD', /\bci\/?cd\b|github actions|gitlab\s+pipelines/i],
  ['GitLab', /\bgitlab\b/i],
  ['ServiceNow', /\bservicenow\b/i],
  ['VMware', /\bvmware\b/i],
  ['Linux', /\blinux\b/i],
  ['Solaris', /\bsolaris\b/i],
  ['Unix', /\bunix\b/i],
  ['Windows', /\bwindows(?:\s+server)?\b/i],
  ['NetBackup', /\bnetbackup\b/i],
  ['CommVault', /\bcommvault\b/i],
  ['Tivoli', /\btivoli\b/i],
  ['LiteSpeed', /\blitespeed\b/i],
  ['SQL Backtrack', /\bsql\s+backtrack\b/i],
  ['High Availability', /\bhigh\s+availability\b/i],
  ['Disaster Recovery', /\bdisaster\s+recovery\b/i],
  ['Go', /\bGo\b|\bgolang\b/],
  ['TypeScript', /\btypescript\b/i],
  ['JavaScript', /\bjavascript\b/i],
  ['Python', /\bpython\b/i],
  ['Rust', /\brust\b/i],
  ['Java', /\bjava\b/i],
  ['Kotlin', /\bkotlin\b/i],
  ['C#', /\bc#\b/i],
  ['C++', /c\+\+/i],
  ['React', /\breact\b/i],
  ['Next.js', /\bnext\.?js\b/i],
  ['Node.js', /\bnode\.?js\b/i],
  ['Kubernetes', /\bkubernetes\b|\bk8s\b/i],
  ['Docker', /\bdocker\b/i],
  ['Terraform', /\bterraform\b/i],
  ['AWS', /\baws\b|\bamazon web services\b/i],
  ['GCP', /\bgcp\b|\bgoogle cloud\b/i],
  ['Redis', /\bredis\b/i],
  ['Kafka', /\bkafka\b/i],
  ['Spark', /\bspark\b/i],
  ['Snowflake', /\bsnowflake\b/i],
  ['gRPC', /\bgrpc\b/i],
  ['GraphQL', /\bgraphql\b/i],
  ['RAG', /\brag\b|retrieval[- ]augmented/i],
  ['LLM Evals', /\b(?:llm|model|ai|rag)\s+eval(?:s|uation)?\b|\bevals\b/i],
  ['LLM', /\bllms?\b|large language model/i],
  ['pgvector', /\bpgvector\b|vector (?:database|search)/i],
  ['Machine Learning', /\bmachine learning\b/i],
  ['PyTorch', /\bpytorch\b/i],
  ['Prometheus', /\bprometheus\b/i],
  ['Grafana', /\bgrafana\b/i],
];

export function extractVocabularySkills(text: string): string[] {
  return SKILL_VOCAB.filter(([, re]) => re.test(text)).map(([name]) => name);
}
