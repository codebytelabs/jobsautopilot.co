export type Tier0SourceFormat = 'docx' | 'pdf' | 'rtf' | 'xml' | 'text';

export type Tier0BlockKind =
  | 'heading'
  | 'paragraph'
  | 'list_item'
  | 'table_row'
  | 'sidebar_block'
  | 'header'
  | 'footer'
  | 'textbox';

export type Tier0ColumnRole = 'sidebar' | 'main' | 'full';

export type ExtractedLinkKind = 'email' | 'linkedin' | 'github' | 'portfolio' | 'other';

export interface ExtractedLink {
  text: string;
  url: string;
  kind?: ExtractedLinkKind;
}

export interface Tier0Block {
  kind: Tier0BlockKind;
  text: string;
  cells?: string[];
  columnRole?: Tier0ColumnRole;
  listLevel?: number;
  isBold?: boolean;
  styleName?: string;
  links?: ExtractedLink[];
}

export interface Tier0Extraction {
  sourceFormat: Tier0SourceFormat;
  plainText: string;
  blocks: Tier0Block[];
  links: ExtractedLink[];
  rawWordCount: number;
}

export type CvSectionKind =
  | 'summary'
  | 'experience'
  | 'skills'
  | 'education'
  | 'certifications'
  | 'projects'
  | 'awards'
  | 'languages'
  | 'publications'
  | 'additional'
  | 'contact'
  | 'unknown';

export interface CvIdentityDto {
  fullName: string;
  headline: string;
  location: string;
  workAuthorization?: string;
}

export interface CvContactDto {
  email?: string;
  phone?: string;
  location?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  otherLinks: ExtractedLink[];
}

export interface CvSkillCategoryDto {
  category: string;
  proficiency?: string;
  skills: string[];
}

export interface CvExperienceDto {
  id: string;
  roleTitle: string;
  company: string;
  period: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  location: string;
  bullets: string[];
}

export interface CvEducationDto {
  id: string;
  degree: string;
  institution: string;
  period?: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  details?: string[];
}

export interface CvCertificationDto {
  id: string;
  name: string;
  issuer?: string;
  date?: string;
  credentialUrl?: string;
}

export interface CvProjectDto {
  id: string;
  name: string;
  role?: string;
  period?: string;
  description?: string;
  bullets: string[];
  url?: string;
}

export interface CvAwardDto {
  id: string;
  title: string;
  issuer?: string;
  date?: string;
}

export interface CvLanguageDto {
  language: string;
  proficiency?: string;
  raw: string;
}

export interface CvPublicationDto {
  id: string;
  title: string;
  venue?: string;
  date?: string;
  url?: string;
}

export interface CvCustomSectionDto {
  title: string;
  items: string[];
}

export interface ExtractionAuditDto {
  rawWordCount: number;
  mappedWordCount: number;
  coverageRatio: number;
  unmappedBlocks: string[];
  warnings: string[];
}

export interface CvProfileV2Dto {
  identity: CvIdentityDto;
  contact: CvContactDto;
  summary: string;
  skillCategories: CvSkillCategoryDto[];
  skills: string[];
  experiences: CvExperienceDto[];
  education: CvEducationDto[];
  certifications: CvCertificationDto[];
  projects: CvProjectDto[];
  awards: CvAwardDto[];
  languages: CvLanguageDto[];
  publications: CvPublicationDto[];
  customSections: CvCustomSectionDto[];
  extractionAudit: ExtractionAuditDto;
  sourceFileName: string;
  updatedAt: string;
}
