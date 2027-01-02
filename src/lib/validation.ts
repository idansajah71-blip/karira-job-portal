import {
  APPLICATION_STATUSES,
  CURRENCIES,
  EXPERIENCE_LEVELS,
  FIELD_TYPES,
  JOB_STATUSES,
  JOB_TYPES,
  RADIUS_OPTIONS,
  SALARY_PERIODS,
  USER_ROLES,
  WORK_MODES,
  type AppearanceSettings,
  type Application,
  type ApplicationStatus,
  type Article,
  type Company,
  type CompanySize,
  type Currency,
  type CustomField,
  type DatabaseSnapshot,
  type ExperienceLevel,
  type FieldErrors,
  type FieldType,
  type Job,
  type JobStatus,
  type JobType,
  type NavItem,
  type PortfolioItem,
  type RadiusStyle,
  type SalaryPeriod,
  type User,
  type UserProfile,
  type UserRole,
  type WorkMode,
} from '../types';
import { APP_SIGNATURE, DB_VERSION, DEFAULT_APPEARANCE, DEFAULT_NAV, SEED_ADMIN_EMAIL, seedUsers } from './seed';
import {
  BANNER_TEMPLATE_IDS,
  closingInfo,
  isHexColor,
  isHttpUrl,
  isImageUrl,
  isValidEmail,
  isValidNavHref,
  isValidPhone,
  normalizeHex,
  slugify,
  daysAgoISO,
} from './utils';

/* -------------------------------------------------------------------------- */
/*  Form value shapes                                                         */
/* -------------------------------------------------------------------------- */

export interface JobFormValues {
  title: string;
  slug: string;
  companyId: string;
  category: string;
  type: JobType;
  workMode: WorkMode;
  experience: ExperienceLevel;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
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
  closingAt: string | null;
  applyUrl: string;
  applyEmail: string;
  bannerUrl: string;
}

export interface CompanyFormValues {
  name: string;
  slug: string;
  industry: string;
  location: string;
  size: string;
  founded: number | null;
  website: string;
  email: string;
  logoUrl: string;
  coverUrl: string;
  brandColor: string;
  about: string;
  culture: string[];
  benefits: string[];
  featured: boolean;
}

export interface ArticleFormValues {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  authorRole: string;
  coverUrl: string;
  tags: string[];
  featured: boolean;
  status: 'published' | 'draft';
  publishedAt: string;
}

export interface CustomFieldFormValues {
  label: string;
  key: string;
  type: FieldType;
  required: boolean;
  active: boolean;
  placeholder: string;
  helpText: string;
  options: string[];
}

export interface NavFormValues {
  label: string;
  href: string;
  visible: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Form validators                                                           */
/* -------------------------------------------------------------------------- */

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FIELD_KEY_RE = /^[a-z][a-z0-9_]{1,39}$/;

function cleanList(items: string[]): string[] {
  return items.map((s) => s.trim()).filter(Boolean);
}

export function validateJobForm(
  values: JobFormValues,
  ctx: { jobs: Job[]; companies: Company[]; ignoreId?: string | null },
): FieldErrors {
  const e: FieldErrors = {};
  const title = values.title.trim();
  if (!title) e.title = 'Job title is required.';
  else if (title.length < 3) e.title = 'Use at least 3 characters.';
  else if (title.length > 90) e.title = 'Keep the title under 90 characters.';

  const slug = values.slug.trim();
  if (!slug) e.slug = 'Slug is required.';
  else if (!SLUG_RE.test(slug)) e.slug = 'Use lowercase letters, numbers, and single hyphens only.';
  else if (ctx.jobs.some((j) => j.slug === slug && j.id !== ctx.ignoreId)) {
    e.slug = 'This slug is already used by another job. Try a more specific one.';
  }

  if (!values.companyId) e.companyId = 'Select the company that is hiring.';
  else if (!ctx.companies.some((c) => c.id === values.companyId)) {
    e.companyId = 'The selected company no longer exists. Choose another company.';
  }

  if (!values.category.trim()) e.category = 'Choose or add a category.';
  if (!JOB_TYPES.includes(values.type)) e.type = 'Select a valid job type.';
  if (!WORK_MODES.includes(values.workMode)) e.workMode = 'Select a valid work mode.';
  if (!EXPERIENCE_LEVELS.includes(values.experience)) e.experience = 'Select a valid experience level.';
  if (!values.location.trim()) e.location = 'Add a city or location.';

  const min = values.salaryMin;
  const max = values.salaryMax;
  if (min !== null && (!Number.isFinite(min) || min < 0)) e.salaryMin = 'Enter a positive number or leave empty.';
  if (max !== null && (!Number.isFinite(max) || max < 0)) e.salaryMax = 'Enter a positive number or leave empty.';
  if (min !== null && max !== null && Number.isFinite(min) && Number.isFinite(max) && min > 0 && max > 0 && min > max) {
    e.salaryMax = 'Maximum salary must be greater than or equal to the minimum.';
  }
  if (!CURRENCIES.includes(values.currency)) e.currency = 'Select a currency.';
  if (!SALARY_PERIODS.includes(values.salaryPeriod)) e.salaryPeriod = 'Select a salary period.';

  const summary = values.summary.trim();
  if (!summary) e.summary = 'Add a short summary — it appears on job cards.';
  else if (summary.length < 20) e.summary = 'Write at least 20 characters so candidates know what makes the role interesting.';
  else if (summary.length > 280) e.summary = 'Keep the summary under 280 characters.';

  const description = values.description.trim();
  if (!description) e.description = 'Add a role description.';
  else if (description.length < 40) e.description = 'Write at least 40 characters for the description.';

  if (cleanList(values.responsibilities).length === 0) e.responsibilities = 'Add at least one responsibility.';
  if (cleanList(values.requirements).length === 0) e.requirements = 'Add at least one requirement.';

  if (values.applyUrl.trim() && !isHttpUrl(values.applyUrl)) {
    e.applyUrl = 'Enter a full URL starting with https:// (or leave empty).';
  }
  if (values.applyEmail.trim() && !isValidEmail(values.applyEmail)) {
    e.applyEmail = 'Enter a valid email address (or leave empty).';
  }
  if (values.bannerUrl.trim() && !isImageUrl(values.bannerUrl)) {
    e.bannerUrl = 'Enter a full image URL starting with https://, upload an image, or leave empty for no banner.';
  }

  if (values.closingAt) {
    const info = closingInfo(values.closingAt);
    if (!info) e.closingAt = 'Enter a valid closing date.';
    else if (values.status === 'published' && info.tone === 'closed') {
      e.closingAt = 'A published job cannot have a closing date in the past.';
    }
  }
  if (!JOB_STATUSES.includes(values.status)) e.status = 'Select a valid status.';

  return e;
}

export function validateCompanyForm(
  values: CompanyFormValues,
  ctx: { companies: Company[]; ignoreId?: string | null },
): FieldErrors {
  const e: FieldErrors = {};
  const name = values.name.trim();
  if (!name) e.name = 'Company name is required.';
  else if (name.length < 2) e.name = 'Use at least 2 characters.';
  else if (name.length > 60) e.name = 'Keep the name under 60 characters.';

  const slug = values.slug.trim();
  if (!slug) e.slug = 'Slug is required.';
  else if (!SLUG_RE.test(slug)) e.slug = 'Use lowercase letters, numbers, and single hyphens only.';
  else if (ctx.companies.some((c) => c.slug === slug && c.id !== ctx.ignoreId)) {
    e.slug = 'This slug is already used by another company.';
  }

  if (!values.industry.trim()) e.industry = 'Industry is required.';
  if (!values.location.trim()) e.location = 'Location is required.';
  if (!values.size.trim()) e.size = 'Select a company size.';
  if (values.founded !== null) {
    const year = new Date().getFullYear();
    if (!Number.isInteger(values.founded) || values.founded < 1800 || values.founded > year) {
      e.founded = `Enter a year between 1800 and ${year}, or leave empty.`;
    }
  }
  if (values.website.trim() && !isHttpUrl(values.website)) {
    e.website = 'Enter a full URL starting with https:// (or leave empty).';
  }
  if (values.email.trim() && !isValidEmail(values.email)) {
    e.email = 'Enter a valid email address (or leave empty).';
  }
  if (values.logoUrl.trim() && !isImageUrl(values.logoUrl)) {
    e.logoUrl = 'Enter a full image URL starting with https://, upload an image, or leave empty to use a monogram.';
  }
  if (values.coverUrl.trim() && !isImageUrl(values.coverUrl)) {
    e.coverUrl = 'Enter a full image URL starting with https://, upload an image, or leave empty for the generated banner.';
  }
  if (!isHexColor(values.brandColor)) e.brandColor = 'Choose a valid hex color, e.g. #2447E0.';

  const about = values.about.trim();
  if (!about) e.about = 'Tell candidates about the company.';
  else if (about.length < 30) e.about = 'Write at least 30 characters.';
  return e;
}

export function validateArticleForm(
  values: ArticleFormValues,
  ctx: { articles: Article[]; ignoreId?: string | null },
): FieldErrors {
  const e: FieldErrors = {};
  const title = values.title.trim();
  if (!title) e.title = 'Article title is required.';
  else if (title.length < 5) e.title = 'Use at least 5 characters.';
  else if (title.length > 120) e.title = 'Keep the title under 120 characters.';

  const slug = values.slug.trim();
  if (!slug) e.slug = 'Slug is required.';
  else if (!SLUG_RE.test(slug)) e.slug = 'Use lowercase letters, numbers, and single hyphens only.';
  else if (ctx.articles.some((a) => a.slug === slug && a.id !== ctx.ignoreId)) {
    e.slug = 'This slug is already used by another article.';
  }

  const excerpt = values.excerpt.trim();
  if (!excerpt) e.excerpt = 'Add a short excerpt for listings and previews.';
  else if (excerpt.length < 30) e.excerpt = 'Write at least 30 characters.';
  else if (excerpt.length > 280) e.excerpt = 'Keep the excerpt under 280 characters.';

  const content = values.content.trim();
  if (!content) e.content = 'Article content is required.';
  else if (content.length < 80) e.content = 'Write at least 80 characters of content.';

  if (!values.category.trim()) e.category = 'Choose or add a category.';
  if (!values.author.trim()) e.author = 'Author name is required.';
  if (values.coverUrl.trim() && !isImageUrl(values.coverUrl)) {
    e.coverUrl = 'Enter a full image URL starting with https://, upload an image, or leave empty for a generated cover.';
  }
  if (!values.publishedAt) e.publishedAt = 'Select a publish date.';
  else if (Number.isNaN(new Date(values.publishedAt).getTime())) e.publishedAt = 'Enter a valid date.';
  if (values.status !== 'published' && values.status !== 'draft') e.status = 'Select a valid status.';
  return e;
}

export function validateCustomFieldForm(
  values: CustomFieldFormValues,
  ctx: { fields: CustomField[]; ignoreId?: string | null },
): FieldErrors {
  const e: FieldErrors = {};
  const label = values.label.trim();
  if (!label) e.label = 'Field label is required.';
  else if (label.length < 2) e.label = 'Use at least 2 characters.';
  else if (label.length > 100) e.label = 'Keep the label under 100 characters.';

  const key = values.key.trim();
  if (!key) e.key = 'Field key is required.';
  else if (!FIELD_KEY_RE.test(key)) e.key = 'Use lowercase letters, numbers, and underscores, starting with a letter (3–40 characters).';
  else if (ctx.fields.some((f) => f.key === key && f.id !== ctx.ignoreId)) {
    e.key = 'This key is already used by another field.';
  }

  if (!FIELD_TYPES.includes(values.type)) e.type = 'Select a valid field type.';

  if (values.type === 'select') {
    const opts = cleanList(values.options);
    if (opts.length === 0) e.options = 'Add at least one option for a dropdown field.';
    else if (opts.some((o) => o.length > 80)) e.options = 'Keep each option under 80 characters.';
    else if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) {
      e.options = 'Options must be unique.';
    }
  }
  if (values.placeholder.trim().length > 120) e.placeholder = 'Keep the placeholder under 120 characters.';
  if (values.helpText.trim().length > 200) e.helpText = 'Keep the help text under 200 characters.';
  return e;
}

export function validateNavForm(values: NavFormValues, ctx: { items: NavItem[]; ignoreId?: string | null }): FieldErrors {
  const e: FieldErrors = {};
  const label = values.label.trim();
  if (!label) e.label = 'Label is required.';
  else if (label.length > 24) e.label = 'Keep the label under 24 characters so it fits the header.';

  const href = values.href.trim();
  if (!href) e.href = 'Link is required.';
  else if (!isValidNavHref(href)) e.href = 'Use a site path such as /jobs or a full https:// URL.';
  else if (ctx.items.some((n) => n.href === href && n.id !== ctx.ignoreId)) {
    e.href = 'Another navigation item already links here.';
  }
  return e;
}

/* -------------------------------------------------------------------------- */
/*  Application answers                                                       */
/* -------------------------------------------------------------------------- */

export function validateAnswer(field: CustomField, value: string | boolean | undefined): string | null {
  if (field.type === 'checkbox') {
    if (field.required && value !== true) return 'Please tick this box to continue.';
    return null;
  }
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return field.required ? `${field.label} is required.` : null;
  switch (field.type) {
    case 'email':
      return isValidEmail(raw) ? null : 'Enter a valid email address, e.g. name@example.com.';
    case 'phone':
      return isValidPhone(raw) ? null : 'Enter a valid phone number (8–20 digits).';
    case 'number': {
      const n = Number(raw);
      if (!Number.isFinite(n)) return 'Enter a valid number.';
      if (n < 0) return 'Enter a positive number.';
      if (raw.length > 15) return 'That number looks too long.';
      return null;
    }
    case 'url':
      return isHttpUrl(raw) ? null : 'Enter a full URL starting with https://.';
    case 'select':
      return field.options.includes(raw) ? null : 'Choose one of the available options.';
    case 'date':
      return Number.isNaN(new Date(raw).getTime()) ? 'Enter a valid date.' : null;
    case 'textarea':
      return raw.length > 2000 ? 'Keep this under 2000 characters.' : null;
    default:
      return raw.length > 160 ? 'Keep this under 160 characters.' : null;
  }
}

/* -------------------------------------------------------------------------- */
/*  Import / export validation                                                */
/* -------------------------------------------------------------------------- */

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string').map((v) => v.trim()).filter(Boolean);
}

function validDateOrNull(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export interface ImportSummary {
  jobs: number;
  companies: number;
  articles: number;
  customFields: number;
  applications: number;
  navItems: number;
}

export type ImportResult =
  | { ok: true; snapshot: DatabaseSnapshot; summary: ImportSummary }
  | { ok: false; errors: string[] };

export function summarizeSnapshot(s: DatabaseSnapshot): ImportSummary {
  return {
    jobs: s.jobs.length,
    companies: s.companies.length,
    articles: s.articles.length,
    customFields: s.customFields.length,
    applications: s.applications.length,
    navItems: s.navItems.length,
  };
}

function normalizeCompany(raw: unknown, path: string, errors: string[]): Company | null {
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return null;
  }
  const start = errors.length;
  const id = str(raw.id).trim();
  const name = str(raw.name).trim();
  const slug = str(raw.slug).trim().toLowerCase();
  if (!id) errors.push(`${path}: missing "id".`);
  if (!name) errors.push(`${path}: "name" is required.`);
  if (!SLUG_RE.test(slug)) errors.push(`${path}: "slug" must contain lowercase letters, numbers and single hyphens.`);
  const brandColor = raw.brandColor === undefined ? '#475569' : str(raw.brandColor);
  if (!isHexColor(brandColor)) errors.push(`${path}: "brandColor" must be a hex color such as #2447E0.`);
  const website = str(raw.website).trim();
  if (website && !isHttpUrl(website)) errors.push(`${path}: "website" must be a full http(s) URL.`);
  const email = str(raw.email).trim();
  if (email && !isValidEmail(email)) errors.push(`${path}: "email" is not a valid email address.`);
  const logoUrl = str(raw.logoUrl).trim();
  if (logoUrl && !isImageUrl(logoUrl)) errors.push(`${path}: "logoUrl" must be a full http(s) URL or an inline image data URL.`);
  const coverUrl = str(raw.coverUrl).trim();
  if (coverUrl && !isImageUrl(coverUrl)) errors.push(`${path}: "coverUrl" must be a full http(s) URL or an inline image data URL.`);
  if (errors.length > start) return null;

  const now = new Date().toISOString();
  return {
    id,
    name,
    slug,
    industry: str(raw.industry).trim() || 'Other',
    location: str(raw.location).trim() || 'Indonesia',
    size: (str(raw.size).trim() || '11-50') as CompanySize,
    founded: typeof raw.founded === 'number' && Number.isFinite(raw.founded) ? raw.founded : null,
    website,
    email,
    about: str(raw.about).trim(),
    culture: normalizeStringArray(raw.culture),
    benefits: normalizeStringArray(raw.benefits),
    logoUrl,
    coverUrl,
    brandColor: isHexColor(brandColor) ? normalizeHex(brandColor) : '#475569',
    featured: raw.featured === true,
    createdAt: validDateOrNull(raw.createdAt) ?? now,
    updatedAt: validDateOrNull(raw.updatedAt) ?? now,
  };
}

function normalizeJob(raw: unknown, path: string, errors: string[]): Job | null {
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return null;
  }
  const start = errors.length;
  const id = str(raw.id).trim();
  const title = str(raw.title).trim();
  const slug = str(raw.slug).trim().toLowerCase();
  const companyId = str(raw.companyId).trim();
  const category = str(raw.category).trim();
  const location = str(raw.location).trim();
  if (!id) errors.push(`${path}: missing "id".`);
  if (title.length < 2) errors.push(`${path}: "title" is required.`);
  if (!SLUG_RE.test(slug)) errors.push(`${path}: "slug" must contain lowercase letters, numbers and single hyphens.`);
  if (!companyId) errors.push(`${path}: "companyId" is required.`);
  if (!category) errors.push(`${path}: "category" is required.`);
  if (!location) errors.push(`${path}: "location" is required.`);
  if (!oneOf(raw.status, JOB_STATUSES)) errors.push(`${path}: "status" must be one of ${JOB_STATUSES.join(', ')}.`);
  if (!oneOf(raw.type, JOB_TYPES)) errors.push(`${path}: "type" must be one of ${JOB_TYPES.join(', ')}.`);
  if (!oneOf(raw.workMode, WORK_MODES)) errors.push(`${path}: "workMode" must be one of ${WORK_MODES.join(', ')}.`);
  if (!oneOf(raw.experience, EXPERIENCE_LEVELS)) errors.push(`${path}: "experience" must be one of ${EXPERIENCE_LEVELS.join(', ')}.`);
  if (raw.currency !== undefined && !oneOf(raw.currency, CURRENCIES)) errors.push(`${path}: "currency" must be IDR, USD or SGD.`);
  if (raw.salaryPeriod !== undefined && !oneOf(raw.salaryPeriod, SALARY_PERIODS)) {
    errors.push(`${path}: "salaryPeriod" must be one of ${SALARY_PERIODS.join(', ')}.`);
  }

  const readSalary = (value: unknown, label: string): number | null | undefined => {
    if (value === undefined || value === null || value === '') return null;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      errors.push(`${path}: "${label}" must be a non-negative number or null.`);
      return undefined;
    }
    return value;
  };
  const salaryMin = readSalary(raw.salaryMin, 'salaryMin');
  const salaryMax = readSalary(raw.salaryMax, 'salaryMax');
  if (typeof salaryMin === 'number' && typeof salaryMax === 'number' && salaryMin > 0 && salaryMax > 0 && salaryMin > salaryMax) {
    errors.push(`${path}: "salaryMin" cannot be greater than "salaryMax".`);
  }

  const applyUrl = str(raw.applyUrl).trim();
  if (applyUrl && !isHttpUrl(applyUrl)) errors.push(`${path}: "applyUrl" must be a full http(s) URL.`);
  const applyEmail = str(raw.applyEmail).trim();
  if (applyEmail && !isValidEmail(applyEmail)) errors.push(`${path}: "applyEmail" is not a valid email address.`);
  const bannerUrl = str(raw.bannerUrl).trim();
  if (bannerUrl && !isImageUrl(bannerUrl)) errors.push(`${path}: "bannerUrl" must be a full http(s) URL or an inline image data URL.`);

  const postedAt = raw.postedAt === undefined ? new Date().toISOString() : validDateOrNull(raw.postedAt);
  if (!postedAt) errors.push(`${path}: "postedAt" is not a valid date.`);
  let closingAt: string | null = null;
  if (raw.closingAt !== undefined && raw.closingAt !== null && raw.closingAt !== '') {
    closingAt = validDateOrNull(raw.closingAt);
    if (!closingAt) errors.push(`${path}: "closingAt" is not a valid date.`);
  }

  if (errors.length > start) return null;
  const now = new Date().toISOString();
  return {
    id,
    title,
    slug,
    companyId,
    category,
    type: raw.type as JobType,
    workMode: raw.workMode as WorkMode,
    experience: raw.experience as ExperienceLevel,
    location,
    salaryMin: typeof salaryMin === 'number' ? salaryMin : null,
    salaryMax: typeof salaryMax === 'number' ? salaryMax : null,
    currency: oneOf(raw.currency, CURRENCIES) ? raw.currency : 'IDR',
    salaryPeriod: oneOf(raw.salaryPeriod, SALARY_PERIODS) ? raw.salaryPeriod : 'month',
    summary: str(raw.summary).trim(),
    description: str(raw.description).trim(),
    responsibilities: normalizeStringArray(raw.responsibilities),
    requirements: normalizeStringArray(raw.requirements),
    benefits: normalizeStringArray(raw.benefits),
    skills: normalizeStringArray(raw.skills),
    featured: raw.featured === true,
    status: raw.status as JobStatus,
    postedAt: postedAt as string,
    closingAt,
    applyUrl,
    applyEmail,
    bannerUrl,
    createdAt: validDateOrNull(raw.createdAt) ?? (postedAt as string),
    updatedAt: validDateOrNull(raw.updatedAt) ?? now,
  };
}

function normalizeArticle(raw: unknown, path: string, errors: string[]): Article | null {
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return null;
  }
  const start = errors.length;
  const id = str(raw.id).trim();
  const title = str(raw.title).trim();
  const slug = str(raw.slug).trim().toLowerCase();
  if (!id) errors.push(`${path}: missing "id".`);
  if (title.length < 2) errors.push(`${path}: "title" is required.`);
  if (!SLUG_RE.test(slug)) errors.push(`${path}: "slug" must contain lowercase letters, numbers and single hyphens.`);
  if (raw.status !== 'published' && raw.status !== 'draft') errors.push(`${path}: "status" must be "published" or "draft".`);
  if (raw.publishedAt !== undefined && raw.publishedAt !== null && raw.publishedAt !== '' && !validDateOrNull(raw.publishedAt)) {
    errors.push(`${path}: "publishedAt" is not a valid date.`);
  }
  const coverUrl = str(raw.coverUrl).trim();
  if (coverUrl && !isImageUrl(coverUrl)) errors.push(`${path}: "coverUrl" must be a full http(s) URL or an inline image data URL.`);
  if (errors.length > start) return null;
  const now = new Date().toISOString();
  const publishedAt = validDateOrNull(raw.publishedAt) ?? now;
  return {
    id,
    title,
    slug,
    excerpt: str(raw.excerpt).trim(),
    content: str(raw.content),
    category: str(raw.category).trim() || 'Career Advice',
    author: str(raw.author).trim() || 'Editorial Team',
    authorRole: str(raw.authorRole).trim(),
    coverUrl,
    tags: normalizeStringArray(raw.tags),
    featured: raw.featured === true,
    status: raw.status === 'published' ? 'published' : 'draft',
    publishedAt,
    createdAt: validDateOrNull(raw.createdAt) ?? publishedAt,
    updatedAt: validDateOrNull(raw.updatedAt) ?? now,
  };
}

function normalizeField(raw: unknown, path: string, errors: string[]): CustomField | null {
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return null;
  }
  const start = errors.length;
  const id = str(raw.id).trim();
  const key = str(raw.key).trim();
  const label = str(raw.label).trim();
  if (!id) errors.push(`${path}: missing "id".`);
  if (!FIELD_KEY_RE.test(key)) errors.push(`${path}: "key" must use lowercase letters, numbers and underscores.`);
  if (!label) errors.push(`${path}: "label" is required.`);
  if (!oneOf(raw.type, FIELD_TYPES)) errors.push(`${path}: "type" must be one of ${FIELD_TYPES.join(', ')}.`);
  const options = normalizeStringArray(raw.options);
  if (raw.type === 'select' && options.length === 0) errors.push(`${path}: select fields need at least one option.`);
  if (errors.length > start) return null;
  return {
    id,
    key,
    label,
    type: raw.type as FieldType,
    required: raw.required === true,
    options: Array.from(new Set(options)),
    placeholder: str(raw.placeholder),
    helpText: str(raw.helpText),
    active: raw.active !== false,
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : 0,
  };
}

function normalizeApplication(raw: unknown, path: string, errors: string[]): Application | null {
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return null;
  }
  const start = errors.length;
  const id = str(raw.id).trim();
  const jobId = str(raw.jobId).trim();
  const applicantName = str(raw.applicantName).trim();
  const applicantEmail = str(raw.applicantEmail).trim();
  if (!id) errors.push(`${path}: missing "id".`);
  if (!jobId) errors.push(`${path}: "jobId" is required.`);
  if (!applicantName) errors.push(`${path}: "applicantName" is required.`);
  if (!isValidEmail(applicantEmail)) errors.push(`${path}: "applicantEmail" is not a valid email address.`);
  if (!oneOf(raw.status, APPLICATION_STATUSES)) errors.push(`${path}: "status" must be one of ${APPLICATION_STATUSES.join(', ')}.`);
  if (raw.submittedAt !== undefined && raw.submittedAt !== null && raw.submittedAt !== '' && !validDateOrNull(raw.submittedAt)) {
    errors.push(`${path}: "submittedAt" is not a valid date.`);
  }
  const answers: Record<string, string | boolean> = {};
  if (raw.answers !== undefined) {
    if (!isRecord(raw.answers)) {
      errors.push(`${path}: "answers" must be an object.`);
    } else {
      for (const [k, v] of Object.entries(raw.answers)) {
        if (typeof v === 'string' || typeof v === 'boolean') answers[k] = v;
        else if (typeof v === 'number' && Number.isFinite(v)) answers[k] = String(v);
      }
    }
  }
  if (errors.length > start) return null;
  return {
    id,
    jobId,
    jobTitle: str(raw.jobTitle).trim() || 'Unknown role',
    companyId: str(raw.companyId).trim(),
    companyName: str(raw.companyName).trim(),
    applicantName,
    applicantEmail,
    applicantPhone: str(raw.applicantPhone).trim(),
    resumeName: str(raw.resumeName).trim(),
    answers,
    status: raw.status as ApplicationStatus,
    submittedAt: validDateOrNull(raw.submittedAt) ?? new Date().toISOString(),
  };
}

function normalizeNavItem(raw: unknown, path: string, errors: string[]): NavItem | null {
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return null;
  }
  const start = errors.length;
  const id = str(raw.id).trim();
  const label = str(raw.label).trim();
  const href = str(raw.href).trim();
  if (!id) errors.push(`${path}: missing "id".`);
  if (!label) errors.push(`${path}: "label" is required.`);
  if (!isValidNavHref(href)) errors.push(`${path}: "href" must be a site path like /jobs or a full https:// URL.`);
  if (errors.length > start) return null;
  return { id, label, href, visible: raw.visible !== false };
}

function normalizePortfolioItem(raw: unknown, path: string, errors: string[]): PortfolioItem | null {
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return null;
  }
  const start = errors.length;
  const id = str(raw.id).trim();
  const title = str(raw.title).trim();
  if (!id) errors.push(`${path}: missing "id".`);
  if (!title) errors.push(`${path}: "title" is required.`);
  const description = str(raw.description).trim();
  const imageUrl = str(raw.imageUrl).trim();
  const link = str(raw.link).trim();
  if (imageUrl && !isImageUrl(imageUrl)) {
    errors.push(`${path}: "imageUrl" must be a full http(s) URL or an inline image data URL.`);
  }
  if (link && !isHttpUrl(link)) errors.push(`${path}: "link" must be a full https:// URL.`);
  if (errors.length > start) return null;
  const now = new Date().toISOString();
  return {
    id,
    title,
    description,
    imageUrl,
    link,
    tags: normalizeStringArray(raw.tags),
    createdAt: validDateOrNull(raw.createdAt) ?? now,
    updatedAt: validDateOrNull(raw.updatedAt) ?? now,
  };
}

function normalizeUser(raw: unknown, path: string, errors: string[]): User | null {
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return null;
  }
  const start = errors.length;
  const id = str(raw.id).trim();
  const name = str(raw.name).trim();
  const email = str(raw.email).trim();
  const passwordHash = str(raw.passwordHash).trim();
  if (!id) errors.push(`${path}: missing "id".`);
  if (!name) errors.push(`${path}: "name" is required.`);
  if (!isValidEmail(email)) errors.push(`${path}: "email" must be a valid email address.`);
  if (!/^(sha256|fnv):[^:]+:.+$/.test(passwordHash)) {
    errors.push(`${path}: "passwordHash" is missing or malformed.`);
  }
  if (raw.role !== undefined && !oneOf(raw.role, USER_ROLES)) {
    errors.push(`${path}: "role" must be user, hrd or admin.`);
  }
  const role: UserRole = oneOf(raw.role, USER_ROLES) ? (raw.role as UserRole) : 'user';

  if (raw.profile !== undefined && !isRecord(raw.profile)) errors.push(`${path}.profile: expected an object.`);
  const rawProfile: Record<string, unknown> = isRecord(raw.profile) ? raw.profile : {};
  const profile: UserProfile = {
    headline: str(rawProfile.headline).trim(),
    bio: str(rawProfile.bio).trim(),
    location: str(rawProfile.location).trim(),
    phone: str(rawProfile.phone).trim(),
    website: str(rawProfile.website).trim(),
    skills: normalizeStringArray(rawProfile.skills),
    avatarUrl: str(rawProfile.avatarUrl).trim(),
    bannerUrl: str(rawProfile.bannerUrl).trim(),
    bannerTemplate: oneOf(rawProfile.bannerTemplate, BANNER_TEMPLATE_IDS) ? str(rawProfile.bannerTemplate).trim() : 'brand',
  };
  if (profile.avatarUrl && !isImageUrl(profile.avatarUrl)) {
    errors.push(`${path}.profile.avatarUrl: must be an image URL or an inline image data URL.`);
  }
  if (profile.bannerUrl && !isImageUrl(profile.bannerUrl)) {
    errors.push(`${path}.profile.bannerUrl: must be an image URL or an inline image data URL.`);
  }
  if (profile.website && !isHttpUrl(profile.website)) {
    errors.push(`${path}.profile.website: must be a full https:// URL.`);
  }

  let portfolio: PortfolioItem[] = [];
  if (raw.portfolio !== undefined) {
    if (!Array.isArray(raw.portfolio)) {
      errors.push(`${path}.portfolio: must be a list.`);
    } else {
      portfolio = [];
      raw.portfolio.forEach((item, i) => {
        const entry = normalizePortfolioItem(item, `${path}.portfolio[${i}]`, errors);
        if (entry) portfolio.push(entry);
      });
    }
  }

  if (errors.length > start) return null;
  const now = new Date().toISOString();
  return {
    id,
    name,
    email,
    passwordHash,
    role,
    isCore: raw.isCore === true,
    profile,
    portfolio,
    createdAt: validDateOrNull(raw.createdAt) ?? now,
    updatedAt: validDateOrNull(raw.updatedAt) ?? now,
  };
}

/**
 * Keep the account invariants intact after any import/salvage:
 * exactly one core admin (role "admin", never deletable from the UI).
 */
function ensureCoreAdmin(users: User[]): User[] {
  const next = users.map((u) => ({ ...u }));
  let coreIndex = next.findIndex((u) => u.isCore);
  if (coreIndex === -1) {
    // Backups made before accounts existed (or hand-edited ones) — restore the
    // seeded admin, upgrading a user that already owns the admin email.
    const seed = seedUsers()[0];
    const emailIndex = next.findIndex((u) => u.email.trim().toLowerCase() === SEED_ADMIN_EMAIL);
    if (emailIndex >= 0) {
      next[emailIndex] = { ...next[emailIndex], isCore: true, role: 'admin' };
      coreIndex = emailIndex;
    } else {
      next.push(seed);
      coreIndex = next.length - 1;
    }
  }
  for (let i = 0; i < next.length; i += 1) {
    if (i === coreIndex) {
      next[i].isCore = true;
      next[i].role = 'admin';
    } else if (next[i].isCore) {
      next[i].isCore = false;
    }
  }
  return next;
}

function normalizeAppearance(raw: unknown, path: string, errors: string[]): AppearanceSettings {
  if (raw === undefined) return { ...DEFAULT_APPEARANCE };
  if (!isRecord(raw)) {
    errors.push(`${path}: expected an object.`);
    return { ...DEFAULT_APPEARANCE };
  }
  const start = errors.length;
  const out: AppearanceSettings = { ...DEFAULT_APPEARANCE };
  const stringKeys: Array<keyof AppearanceSettings> = [
    'brandName',
    'tagline',
    'primaryColor',
    'accentColor',
    'heroEyebrow',
    'heroTitle',
    'heroSubtitle',
    'heroSearchPlaceholder',
    'announcementText',
    'footerText',
    'contactEmail',
    'contactPhone',
    'contactAddress',
    'logoUrl',
  ];
  for (const key of stringKeys) {
    const value = raw[key];
    if (value === undefined) continue;
    if (typeof value !== 'string') {
      errors.push(`${path}.${key}: expected text.`);
      continue;
    }
    (out as unknown as Record<string, string>)[key] = value.trim();
  }
  if (raw.showStats !== undefined) {
    if (typeof raw.showStats !== 'boolean') errors.push(`${path}.showStats: expected true or false.`);
    else out.showStats = raw.showStats;
  }
  if (raw.announcementEnabled !== undefined) {
    if (typeof raw.announcementEnabled !== 'boolean') errors.push(`${path}.announcementEnabled: expected true or false.`);
    else out.announcementEnabled = raw.announcementEnabled;
  }
  if (raw.radius !== undefined) {
    if (!oneOf(raw.radius, RADIUS_OPTIONS)) errors.push(`${path}.radius: must be compact, balanced or rounded.`);
    else out.radius = raw.radius as RadiusStyle;
  }
  if (!isHexColor(out.primaryColor)) errors.push(`${path}.primaryColor: must be a hex color such as #2447E0.`);
  if (!isHexColor(out.accentColor)) errors.push(`${path}.accentColor: must be a hex color such as #F59E0B.`);
  if (!out.brandName) errors.push(`${path}.brandName: brand name cannot be empty.`);
  if (!out.heroTitle) errors.push(`${path}.heroTitle: hero title cannot be empty.`);
  if (out.contactEmail && !isValidEmail(out.contactEmail)) errors.push(`${path}.contactEmail: not a valid email address.`);
  if (errors.length > start) return { ...DEFAULT_APPEARANCE };
  out.primaryColor = normalizeHex(out.primaryColor);
  out.accentColor = normalizeHex(out.accentColor);
  return out;
}

export function validateImportObject(parsed: unknown): ImportResult {
  const errors: string[] = [];
  if (!isRecord(parsed)) {
    return { ok: false, errors: ['The imported JSON must be an object produced by Karira’s export.'] };
  }

  if ('app' in parsed && parsed.app !== APP_SIGNATURE) {
    return { ok: false, errors: [`This file was not exported from Karira (found app "${String(parsed.app)}").`] };
  }
  if ('schemaVersion' in parsed) {
    const v = parsed.schemaVersion;
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      return { ok: false, errors: ['"schemaVersion" must be a number.'] };
    }
    if (v > DB_VERSION) {
      return { ok: false, errors: [`This backup uses schema version ${v}, but this app only supports up to version ${DB_VERSION}.`] };
    }
  }

  const payload: Raw = isRecord(parsed.data) ? parsed.data : parsed;
  const knownKeys = ['jobs', 'companies', 'articles', 'customFields', 'applications', 'appearance', 'navItems'];
  if (!knownKeys.some((k) => k in payload)) {
    return {
      ok: false,
      errors: ['No Karira data collections were found. Expected a backup exported from Admin → Data & Backup.'],
    };
  }

  const readArray = (key: string): unknown[] => {
    const value = payload[key];
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
      errors.push(`"${key}" must be a list.`);
      return [];
    }
    return value;
  };

  const rawCompanies = readArray('companies');
  const rawJobs = readArray('jobs');
  const rawArticles = readArray('articles');
  const rawFields = readArray('customFields');
  const rawApps = readArray('applications');
  const rawNav = payload.navItems === undefined ? null : readArray('navItems');
  const rawUsers = payload.users === undefined ? null : readArray('users');

  const companies: Company[] = [];
  rawCompanies.forEach((item, i) => {
    const c = normalizeCompany(item, `companies[${i}]`, errors);
    if (c) companies.push(c);
  });
  const jobs: Job[] = [];
  rawJobs.forEach((item, i) => {
    const j = normalizeJob(item, `jobs[${i}]`, errors);
    if (j) jobs.push(j);
  });
  const articles: Article[] = [];
  rawArticles.forEach((item, i) => {
    const a = normalizeArticle(item, `articles[${i}]`, errors);
    if (a) articles.push(a);
  });
  const customFields: CustomField[] = [];
  rawFields.forEach((item, i) => {
    const f = normalizeField(item, `customFields[${i}]`, errors);
    if (f) customFields.push(f);
  });
  const applications: Application[] = [];
  rawApps.forEach((item, i) => {
    const a = normalizeApplication(item, `applications[${i}]`, errors);
    if (a) applications.push(a);
  });
  let navItems: NavItem[] = DEFAULT_NAV.map((n) => ({ ...n }));
  if (rawNav) {
    navItems = [];
    rawNav.forEach((item, i) => {
      const n = normalizeNavItem(item, `navItems[${i}]`, errors);
      if (n) navItems.push(n);
    });
    if (navItems.length > 8) errors.push(`navItems: a maximum of 8 navigation items is supported (found ${navItems.length}).`);
  }
  const appearance = normalizeAppearance(payload.appearance, 'appearance', errors);
  // Backups made before accounts existed simply get the seeded core admin.
  let users: User[] = rawUsers === null ? seedUsers() : [];
  if (rawUsers) {
    rawUsers.forEach((item, i) => {
      const u = normalizeUser(item, `users[${i}]`, errors);
      if (u) users.push(u);
    });
  }
  const checkUnique = (items: Array<{ id: string; slug?: string }>, collection: string) => {
    const ids = new Set<string>();
    const slugs = new Set<string>();
    for (const item of items) {
      if (ids.has(item.id)) errors.push(`${collection}: duplicate id "${item.id}".`);
      ids.add(item.id);
      if (item.slug !== undefined) {
        if (slugs.has(item.slug)) errors.push(`${collection}: duplicate slug "${item.slug}".`);
        slugs.add(item.slug);
      }
    }
  };
  checkUnique(companies, 'companies');
  checkUnique(jobs, 'jobs');
  checkUnique(articles, 'articles');
  checkUnique(customFields, 'customFields');
  checkUnique(applications, 'applications');
  checkUnique(navItems, 'navItems');
  checkUnique(
    users.map((u) => ({ id: u.id })),
    'users',
  );
  const emails = new Set<string>();
  for (const u of users) {
    const key = u.email.trim().toLowerCase();
    if (emails.has(key)) errors.push(`users: duplicate email "${u.email}".`);
    emails.add(key);
  }
  const keys = new Set<string>();
  for (const f of customFields) {
    if (keys.has(f.key)) errors.push(`customFields: duplicate key "${f.key}".`);
    keys.add(f.key);
  }

  // Referential integrity
  const companyIds = new Set(companies.map((c) => c.id));
  for (const job of jobs) {
    if (!companyIds.has(job.companyId)) {
      errors.push(`jobs: "${job.title}" references a company that does not exist (companyId "${job.companyId}").`);
    }
  }
  const navHrefs = new Set<string>();
  for (const n of navItems) {
    if (navHrefs.has(n.href)) errors.push(`navItems: duplicate link "${n.href}".`);
    navHrefs.add(n.href);
  }

  if (errors.length > 0) {
    const shown = errors.slice(0, 14);
    if (errors.length > shown.length) shown.push(`…and ${errors.length - shown.length} more issue${errors.length - shown.length === 1 ? '' : 's'}.`);
    return { ok: false, errors: shown };
  }

  const jobIds = new Set(jobs.map((j) => j.id));
  const rawSaved = Array.isArray(payload.savedJobIds) ? payload.savedJobIds : [];
  const savedJobIds = rawSaved.filter((v): v is string => typeof v === 'string' && jobIds.has(v));

  const sortedFields = [...customFields].sort((a, b) => a.order - b.order).map((f, index) => ({ ...f, order: index }));

  const snapshot: DatabaseSnapshot = {
    jobs,
    companies,
    articles,
    customFields: sortedFields,
    applications,
    appearance,
    navItems,
    savedJobIds,
    users: ensureCoreAdmin(users),
  };
  return { ok: true, snapshot, summary: summarizeSnapshot(snapshot) };
}

export function parseImportText(text: string): ImportResult {
  if (!text || !text.trim()) {
    return { ok: false, errors: ['Paste JSON or choose a backup file to import.'] };
  }
  if (text.length > 5_000_000) {
    return { ok: false, errors: ['That file is larger than 5 MB. Please import a smaller backup.'] };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unexpected token';
    return { ok: false, errors: [`The file is not valid JSON (${detail}). Check for missing commas, quotes, or brackets.`] };
  }
  return validateImportObject(parsed);
}

/**
 * Defensive sanitizer for data restored from localStorage.
 *
 * 1. If the stored snapshot is fully valid, it is returned as-is.
 * 2. If it has problems (e.g. one hand-edited or legacy record), salvage every valid
 *    record and drop only what is broken, so a single bad row never wipes the workspace.
 *    Jobs whose company is missing are kept on purpose: the editor shows a
 *    "Missing company" warning and public pages fall back to "Confidential Company".
 * 3. If nothing usable is found, return null so the caller can fall back to demo data.
 */
export function sanitizeStoredSnapshot(raw: unknown): DatabaseSnapshot | null {
  if (!isRecord(raw)) return null;
  const strict = validateImportObject({ app: APP_SIGNATURE, schemaVersion: DB_VERSION, data: raw });
  if (strict.ok) return strict.snapshot;

  const listKeys = ['jobs', 'companies', 'articles', 'customFields', 'applications', 'navItems'] as const;
  if (!listKeys.some((key) => Array.isArray(raw[key]))) return null;

  const errors: string[] = [];
  const readList = (key: string): unknown[] => (Array.isArray(raw[key]) ? (raw[key] as unknown[]) : []);
  const keepUnique = <T,>(items: T[], keysOf: (item: T) => string[]): T[] => {
    const seen = new Set<string>();
    return items.filter((item) => {
      const keys = keysOf(item);
      if (keys.some((key) => seen.has(key))) return false;
      for (const key of keys) seen.add(key);
      return true;
    });
  };
  const normalizeList = <T,>(
    key: string,
    normalize: (item: unknown, path: string, errs: string[]) => T | null,
    keysOf: (item: T) => string[],
  ): T[] =>
    keepUnique(
      readList(key)
        .map((item, index) => normalize(item, `${key}[${index}]`, errors))
        .filter((item): item is T => item !== null),
      keysOf,
    );

  const companies = normalizeList('companies', normalizeCompany, (c) => [`id:${c.id}`, `slug:${c.slug}`]);
  const jobs = normalizeList('jobs', normalizeJob, (j) => [`id:${j.id}`, `slug:${j.slug}`]);
  const articles = normalizeList('articles', normalizeArticle, (a) => [`id:${a.id}`, `slug:${a.slug}`]);
  const customFields = normalizeList('customFields', normalizeField, (f) => [`id:${f.id}`, `key:${f.key}`]);
  const applications = normalizeList('applications', normalizeApplication, (a) => [`id:${a.id}`]);
  const navItems =
    raw.navItems === undefined
      ? DEFAULT_NAV.map((n) => ({ ...n }))
      : normalizeList('navItems', normalizeNavItem, (n) => [`id:${n.id}`, `href:${n.href}`]).slice(0, 8);
  const appearance = normalizeAppearance(raw.appearance, 'appearance', errors);
  const users = Array.isArray(raw.users)
    ? normalizeList('users', normalizeUser, (u) => [`id:${u.id}`, `email:${u.email.trim().toLowerCase()}`])
    : seedUsers();

  const jobIds = new Set(jobs.map((j) => j.id));
  const savedJobIds = Array.isArray(raw.savedJobIds)
    ? raw.savedJobIds.filter((v): v is string => typeof v === 'string' && jobIds.has(v))
    : [];

  return {
    jobs,
    companies,
    articles,
    customFields: [...customFields].sort((a, b) => a.order - b.order).map((f, index) => ({ ...f, order: index })),
    applications,
    appearance,
    navItems,
    savedJobIds,
    users: ensureCoreAdmin(users),
  };
}

/* -------------------------------------------------------------------------- */
/*  Generic helpers                                                           */
/* -------------------------------------------------------------------------- */

export function slugFromTitle(value: string): string {
  return slugify(value);
}

export function defaultPublishedAt(): string {
  return daysAgoISO(0, 9);
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}
