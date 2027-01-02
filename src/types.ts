export const JOB_STATUSES = ['published', 'draft', 'archived'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'] as const;
export type JobType = (typeof JOB_TYPES)[number];

export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const EXPERIENCE_LEVELS = [
  'Entry level',
  'Associate',
  'Mid level',
  'Senior level',
  'Lead / Manager',
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const CURRENCIES = ['IDR', 'USD', 'SGD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const SALARY_PERIODS = ['month', 'year', 'hour', 'project'] as const;
export type SalaryPeriod = (typeof SALARY_PERIODS)[number];

export const APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'rejected'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const FIELD_TYPES = [
  'text',
  'textarea',
  'email',
  'phone',
  'number',
  'url',
  'select',
  'checkbox',
  'date',
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'] as const;
export type CompanySize = (typeof COMPANY_SIZES)[number];

export const RADIUS_OPTIONS = ['compact', 'balanced', 'rounded'] as const;
export type RadiusStyle = (typeof RADIUS_OPTIONS)[number];

export interface Company {
  id: string;
  name: string;
  slug: string;
  industry: string;
  location: string;
  size: CompanySize | string;
  founded?: number | null;
  website?: string;
  email?: string;
  about: string;
  culture: string[];
  benefits: string[];
  logoUrl?: string;
  /** Optional banner photo for the company page header; empty = generated gradient. */
  coverUrl?: string;
  brandColor: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Job {
  id: string;
  title: string;
  slug: string;
  companyId: string;
  category: string;
  type: JobType;
  workMode: WorkMode;
  experience: ExperienceLevel;
  location: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency: Currency;
  salaryPeriod: SalaryPeriod;
  summary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  skills: string[];
  featured: boolean;
  status: JobStatus;
  postedAt: string;
  closingAt?: string | null;
  applyUrl?: string;
  applyEmail?: string;
  /** Optional cover photo shown at the top of the job detail page; empty = no banner. */
  bannerUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  authorRole?: string;
  coverUrl?: string;
  tags: string[];
  featured: boolean;
  status: 'published' | 'draft';
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomField {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
  placeholder?: string;
  helpText?: string;
  active: boolean;
  order: number;
}

export type ApplicationAnswer = string | boolean;

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  resumeName?: string;
  answers: Record<string, ApplicationAnswer>;
  status: ApplicationStatus;
  submittedAt: string;
}

export interface AppearanceSettings {
  brandName: string;
  /** Header/footer brand logo: remote URL or compressed data URL. Empty = default mark. */
  logoUrl?: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
  radius: RadiusStyle;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroSearchPlaceholder: string;
  showStats: boolean;
  announcementEnabled: boolean;
  announcementText: string;
  footerText: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  visible: boolean;
}

export const USER_ROLES = ['user', 'hrd', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  /** Optional project image: remote URL or compressed data URL. */
  imageUrl?: string;
  link?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  /** Short professional headline, e.g. "Frontend Engineer". */
  headline: string;
  bio: string;
  location: string;
  phone: string;
  website: string;
  skills: string[];
  /** Avatar photo: remote URL or compressed data URL. Empty = initials. */
  avatarUrl: string;
  /** Public profile cover photo: remote URL or compressed data URL. Empty = color template. */
  bannerUrl?: string;
  /** Id of the gradient template used when there is no bannerUrl. Defaults to "brand". */
  bannerTemplate?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  /** Salted hash: "sha256:<hex>" (or "fnv:<hex>" fallback on insecure contexts). */
  passwordHash: string;
  role: UserRole;
  /**
   * Core admin account. Its role can never be changed and it can never be
   * deleted or demoted — everything else can be managed from Admin → Users.
   */
  isCore?: boolean;
  profile: UserProfile;
  portfolio: PortfolioItem[];
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseSnapshot {
  jobs: Job[];
  companies: Company[];
  articles: Article[];
  customFields: CustomField[];
  applications: Application[];
  appearance: AppearanceSettings;
  navItems: NavItem[];
  savedJobIds: string[];
  users: User[];
}

export interface ExportEnvelope {
  app: 'karira-job-portal';
  schemaVersion: number;
  exportedAt: string;
  data: DatabaseSnapshot;
}

export type FieldErrors = Record<string, string>;
