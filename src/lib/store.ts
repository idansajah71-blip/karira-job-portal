import { create } from 'zustand';
import type {
  AppearanceSettings,
  Application,
  ApplicationAnswer,
  ApplicationStatus,
  Article,
  Company,
  CustomField,
  DatabaseSnapshot,
  ExportEnvelope,
  Job,
  JobStatus,
  NavItem,
  PortfolioItem,
  User,
  UserProfile,
  UserRole,
} from '../types';
import {
  APP_SIGNATURE,
  DB_VERSION,
  DEFAULT_APPEARANCE,
  DEFAULT_CUSTOM_FIELDS,
  DEFAULT_NAV,
  STORAGE_KEY,
  createSeedSnapshot,
} from './seed';
import { clampClosedDate, cleanStrings } from './jobs';
import {
  sanitizeStoredSnapshot,
  validateCompanyForm,
  validateJobForm,
  validateArticleForm,
  validateCustomFieldForm,
  validateNavForm,
  type ArticleFormValues,
  type CompanyFormValues,
  type CustomFieldFormValues,
  type JobFormValues,
  type NavFormValues,
} from './validation';
import { copySlug, normalizeHex, safeDate, uid, uniqueSlug } from './utils';

const DATA_KEYS: Array<keyof DatabaseSnapshot> = [
  'jobs',
  'companies',
  'articles',
  'customFields',
  'applications',
  'appearance',
  'navItems',
  'savedJobIds',
  'users',
];

export function snapshotOf(state: DatabaseSnapshot): DatabaseSnapshot {
  return {
    jobs: state.jobs,
    companies: state.companies,
    articles: state.articles,
    customFields: state.customFields,
    applications: state.applications,
    appearance: state.appearance,
    navItems: state.navItems,
    savedJobIds: state.savedJobIds,
    users: state.users,
  };
}

function readStoredSnapshot(): DatabaseSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const data =
      parsed && typeof parsed === 'object' && 'data' in parsed
        ? (parsed as { data: unknown }).data
        : parsed;
    return sanitizeStoredSnapshot(data);
  } catch (err) {
    console.warn('[Karira] Could not read saved data. Falling back to demo data.', err);
    return null;
  }
}

function writeSnapshot(snapshot: DatabaseSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    const envelope: ExportEnvelope = {
      app: APP_SIGNATURE,
      schemaVersion: DB_VERSION,
      exportedAt: new Date().toISOString(),
      data: snapshot,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch (err) {
    window.dispatchEvent(
      new CustomEvent('karira:storage-error', {
        detail: err instanceof Error ? err.message : 'Local storage is unavailable.',
      }),
    );
  }
}

function loadInitialState(): { snapshot: DatabaseSnapshot; fromStorage: boolean } {
  const stored = readStoredSnapshot();
  if (stored) return { snapshot: stored, fromStorage: true };
  return { snapshot: createSeedSnapshot(), fromStorage: false };
}

const boot = loadInitialState();

function cleanJobValues(values: JobFormValues): Omit<Job, 'id' | 'postedAt' | 'createdAt' | 'updatedAt'> {
  return {
    title: values.title.trim(),
    slug: values.slug.trim().toLowerCase(),
    companyId: values.companyId,
    category: values.category.trim(),
    type: values.type,
    workMode: values.workMode,
    experience: values.experience,
    location: values.location.trim(),
    salaryMin: values.salaryMin,
    salaryMax: values.salaryMax,
    currency: values.currency,
    salaryPeriod: values.salaryPeriod,
    summary: values.summary.trim(),
    description: values.description.trim(),
    responsibilities: cleanStrings(values.responsibilities),
    requirements: cleanStrings(values.requirements),
    benefits: cleanStrings(values.benefits),
    skills: cleanStrings(values.skills),
    featured: values.featured,
    status: values.status,
    closingAt: clampClosedDate(values.closingAt, values.status),
    applyUrl: values.applyUrl.trim(),
    applyEmail: values.applyEmail.trim(),
    bannerUrl: values.bannerUrl.trim(),
  };
}

export interface DB extends DatabaseSnapshot {
  /* Jobs */
  createJob(input: JobFormValues): Job;
  updateJob(id: string, input: JobFormValues): Job | null;
  deleteJob(id: string): void;
  duplicateJob(id: string): Job | null;
  setJobStatus(id: string, status: JobStatus): void;
  /* Companies */
  createCompany(input: CompanyFormValues): Company;
  updateCompany(id: string, input: CompanyFormValues): Company | null;
  setCompanyLogo(id: string, logoUrl: string): Company | null;
  deleteCompany(id: string): { ok: boolean; error?: string };
  /* Articles */
  createArticle(input: ArticleFormValues): Article;
  updateArticle(id: string, input: ArticleFormValues): Article | null;
  deleteArticle(id: string): void;
  setArticleStatus(id: string, status: 'published' | 'draft'): void;
  /* Custom fields */
  addCustomField(input: CustomFieldFormValues): CustomField;
  updateCustomField(id: string, input: CustomFieldFormValues): CustomField | null;
  deleteCustomField(id: string): void;
  moveCustomField(id: string, direction: -1 | 1): void;
  setCustomFieldActive(id: string, active: boolean): void;
  resetCustomFields(): void;
  /* Applications */
  submitApplication(input: {
    jobId: string;
    jobTitle: string;
    companyId: string;
    companyName: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone?: string;
    resumeName?: string;
    answers: Record<string, ApplicationAnswer>;
  }): Application;
  updateApplicationStatus(id: string, status: ApplicationStatus): void;
  deleteApplication(id: string): void;
  /* Appearance & navigation */
  updateAppearance(patch: Partial<AppearanceSettings>): void;
  resetAppearance(): void;
  addNavItem(input: NavFormValues): NavItem;
  updateNavItem(id: string, input: NavFormValues): void;
  deleteNavItem(id: string): void;
  moveNavItem(id: string, direction: -1 | 1): void;
  resetNav(): void;
  /* Saved jobs */
  toggleSaved(jobId: string): boolean;
  clearSaved(): void;
  /* Accounts */
  registerUser(input: { name: string; email: string; passwordHash: string }): { ok: boolean; error?: string; user?: User };
  updateUser(id: string, patch: { name?: string; profile?: Partial<UserProfile> }): User | null;
  setUserRole(id: string, role: UserRole): { ok: boolean; error?: string };
  setUserPassword(id: string, passwordHash: string): { ok: boolean; error?: string };
  deleteUser(id: string): { ok: boolean; error?: string };
  addPortfolioItem(userId: string, input: PortfolioInput): PortfolioItem;
  updatePortfolioItem(userId: string, itemId: string, input: PortfolioInput): PortfolioItem | null;
  deletePortfolioItem(userId: string, itemId: string): void;
  /* Data */
  importSnapshot(snapshot: DatabaseSnapshot): void;
  resetDemoData(): void;
  clearAllData(): void;
  reloadFromStorage(): void;
}

export interface PortfolioInput {
  title: string;
  description: string;
  imageUrl?: string;
  link?: string;
  tags: string[];
}

/** True while an external (cross-tab) snapshot is being applied to the store. */
let suppressPersist = false;

export const useDB = create<DB>()((set, get) => ({
  ...boot.snapshot,

  /* ----------------------------- Jobs ----------------------------- */
  createJob(input) {
    const now = new Date().toISOString();
    const job: Job = {
      ...cleanJobValues(input),
      id: uid('job'),
      postedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ jobs: [job, ...s.jobs] }));
    return job;
  },

  updateJob(id, input) {
    const existing = get().jobs.find((j) => j.id === id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const next: Job = {
      ...existing,
      ...cleanJobValues(input),
      // Refresh the posting date when a non-published job goes live.
      postedAt: existing.status !== 'published' && input.status === 'published' ? now : existing.postedAt,
      updatedAt: now,
    };
    set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? next : j)) }));
    return next;
  },

  deleteJob(id) {
    set((s) => ({
      jobs: s.jobs.filter((j) => j.id !== id),
      savedJobIds: s.savedJobIds.filter((sid) => sid !== id),
    }));
  },

  duplicateJob(id) {
    const source = get().jobs.find((j) => j.id === id);
    if (!source) return null;
    const now = new Date().toISOString();
    const copy: Job = {
      ...source,
      id: uid('job'),
      title: `${source.title} (Copy)`,
      slug: copySlug(source.slug, get().jobs.map((j) => j.slug)),
      status: 'draft',
      featured: false,
      postedAt: now,
      closingAt: source.closingAt && (safeDate(source.closingAt)?.getTime() ?? 0) < Date.now() ? null : source.closingAt,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ jobs: [copy, ...s.jobs] }));
    return copy;
  },

  setJobStatus(id, status) {
    const now = new Date().toISOString();
    set((s) => ({
      jobs: s.jobs.map((j) => {
        if (j.id !== id) return j;
        const goingLive = status === 'published' && j.status !== 'published';
        return {
          ...j,
          status,
          postedAt: goingLive ? now : j.postedAt,
          closingAt: status === 'published' ? clampClosedDate(j.closingAt, 'published') : j.closingAt,
          updatedAt: now,
        };
      }),
    }));
  },

  /* --------------------------- Companies --------------------------- */
  createCompany(input) {
    const now = new Date().toISOString();
    const company: Company = {
      id: uid('co'),
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      industry: input.industry.trim(),
      location: input.location.trim(),
      size: input.size,
      founded: input.founded,
      website: input.website.trim(),
      email: input.email.trim(),
      about: input.about.trim(),
      culture: cleanStrings(input.culture),
      benefits: cleanStrings(input.benefits),
      logoUrl: input.logoUrl.trim(),
      coverUrl: input.coverUrl.trim(),
      brandColor: normalizeHex(input.brandColor),
      featured: input.featured,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ companies: [...s.companies, company] }));
    return company;
  },

  updateCompany(id, input) {
    const existing = get().companies.find((c) => c.id === id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const next: Company = {
      ...existing,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      industry: input.industry.trim(),
      location: input.location.trim(),
      size: input.size,
      founded: input.founded,
      website: input.website.trim(),
      email: input.email.trim(),
      about: input.about.trim(),
      culture: cleanStrings(input.culture),
      benefits: cleanStrings(input.benefits),
      logoUrl: input.logoUrl.trim(),
      coverUrl: input.coverUrl.trim(),
      brandColor: normalizeHex(input.brandColor),
      featured: input.featured,
      updatedAt: now,
    };
    set((s) => ({ companies: s.companies.map((c) => (c.id === id ? next : c)) }));
    return next;
  },

  setCompanyLogo(id, logoUrl) {
    const existing = get().companies.find((c) => c.id === id);
    if (!existing) return null;
    const next: Company = { ...existing, logoUrl: logoUrl.trim(), updatedAt: new Date().toISOString() };
    set((s) => ({ companies: s.companies.map((c) => (c.id === id ? next : c)) }));
    return next;
  },

  deleteCompany(id) {
    const company = get().companies.find((c) => c.id === id);
    if (!company) return { ok: false, error: 'Company not found.' };
    const linked = get().jobs.filter((j) => j.companyId === id);
    if (linked.length > 0) {
      return {
        ok: false,
        error: `Cannot delete ${company.name}: ${linked.length} job${linked.length === 1 ? '' : 's'} still use this company. Reassign or delete those jobs first.`,
      };
    }
    set((s) => ({ companies: s.companies.filter((c) => c.id !== id) }));
    return { ok: true };
  },

  /* ---------------------------- Articles --------------------------- */
  createArticle(input) {
    const now = new Date().toISOString();
    const article: Article = {
      id: uid('art'),
      title: input.title.trim(),
      slug: input.slug.trim().toLowerCase(),
      excerpt: input.excerpt.trim(),
      content: input.content.trim(),
      category: input.category.trim(),
      author: input.author.trim(),
      authorRole: input.authorRole.trim(),
      coverUrl: input.coverUrl.trim(),
      tags: cleanStrings(input.tags),
      featured: input.featured,
      status: input.status,
      publishedAt: safeDate(input.publishedAt)?.toISOString() ?? now,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ articles: [article, ...s.articles] }));
    return article;
  },

  updateArticle(id, input) {
    const existing = get().articles.find((a) => a.id === id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const next: Article = {
      ...existing,
      title: input.title.trim(),
      slug: input.slug.trim().toLowerCase(),
      excerpt: input.excerpt.trim(),
      content: input.content.trim(),
      category: input.category.trim(),
      author: input.author.trim(),
      authorRole: input.authorRole.trim(),
      coverUrl: input.coverUrl.trim(),
      tags: cleanStrings(input.tags),
      featured: input.featured,
      status: input.status,
      publishedAt: safeDate(input.publishedAt)?.toISOString() ?? existing.publishedAt,
      updatedAt: now,
    };
    set((s) => ({ articles: s.articles.map((a) => (a.id === id ? next : a)) }));
    return next;
  },

  deleteArticle(id) {
    set((s) => ({ articles: s.articles.filter((a) => a.id !== id) }));
  },

  setArticleStatus(id, status) {
    const now = new Date().toISOString();
    set((s) => ({
      articles: s.articles.map((a) => (a.id === id ? { ...a, status, updatedAt: now } : a)),
    }));
  },

  /* --------------------------- Custom fields ----------------------- */
  addCustomField(input) {
    const fields = get().customFields;
    const maxOrder = fields.reduce((max, f) => Math.max(max, f.order), -1);
    const field: CustomField = {
      id: uid('cf'),
      key: input.key.trim().toLowerCase(),
      label: input.label.trim(),
      type: input.type,
      required: input.required,
      options: input.type === 'select' ? cleanStrings(input.options) : [],
      placeholder: input.placeholder.trim(),
      helpText: input.helpText.trim(),
      active: input.active,
      order: maxOrder + 1,
    };
    set({ customFields: [...fields, field] });
    return field;
  },

  updateCustomField(id, input) {
    const existing = get().customFields.find((f) => f.id === id);
    if (!existing) return null;
    const next: CustomField = {
      ...existing,
      key: input.key.trim().toLowerCase(),
      label: input.label.trim(),
      type: input.type,
      required: input.required,
      options: input.type === 'select' ? cleanStrings(input.options) : [],
      placeholder: input.placeholder.trim(),
      helpText: input.helpText.trim(),
      active: input.active,
    };
    set((s) => ({ customFields: s.customFields.map((f) => (f.id === id ? next : f)) }));
    return next;
  },

  deleteCustomField(id) {
    set((s) => ({
      customFields: s.customFields
        .filter((f) => f.id !== id)
        .sort((a, b) => a.order - b.order)
        .map((f, index) => ({ ...f, order: index })),
    }));
  },

  moveCustomField(id, direction) {
    const sorted = [...get().customFields].sort((a, b) => a.order - b.order);
    const index = sorted.findIndex((f) => f.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= sorted.length) return;
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    set({ customFields: sorted.map((f, i) => ({ ...f, order: i })) });
  },

  setCustomFieldActive(id, active) {
    set((s) => ({ customFields: s.customFields.map((f) => (f.id === id ? { ...f, active } : f)) }));
  },

  resetCustomFields() {
    set({ customFields: DEFAULT_CUSTOM_FIELDS.map((f) => ({ ...f, options: [...f.options] })) });
  },

  /* -------------------------- Applications ------------------------- */
  submitApplication(input) {
    const application: Application = {
      id: uid('app'),
      jobId: input.jobId,
      jobTitle: input.jobTitle,
      companyId: input.companyId,
      companyName: input.companyName,
      applicantName: input.applicantName.trim(),
      applicantEmail: input.applicantEmail.trim(),
      applicantPhone: input.applicantPhone?.trim() ?? '',
      resumeName: input.resumeName?.trim() ?? '',
      answers: { ...input.answers },
      status: 'new',
      submittedAt: new Date().toISOString(),
    };
    set((s) => ({ applications: [application, ...s.applications] }));
    return application;
  },

  updateApplicationStatus(id, status) {
    set((s) => ({ applications: s.applications.map((a) => (a.id === id ? { ...a, status } : a)) }));
  },

  deleteApplication(id) {
    set((s) => ({ applications: s.applications.filter((a) => a.id !== id) }));
  },

  /* ---------------------- Appearance & navigation ------------------ */
  updateAppearance(patch) {
    set((s) => ({ appearance: { ...s.appearance, ...patch } }));
  },

  resetAppearance() {
    set({ appearance: { ...DEFAULT_APPEARANCE } });
  },

  addNavItem(input) {
    const item: NavItem = {
      id: uid('nav'),
      label: input.label.trim(),
      href: input.href.trim(),
      visible: input.visible,
    };
    set((s) => ({ navItems: [...s.navItems, item] }));
    return item;
  },

  updateNavItem(id, input) {
    set((s) => ({
      navItems: s.navItems.map((n) =>
        n.id === id ? { ...n, label: input.label.trim(), href: input.href.trim(), visible: input.visible } : n,
      ),
    }));
  },

  deleteNavItem(id) {
    set((s) => ({ navItems: s.navItems.filter((n) => n.id !== id) }));
  },

  moveNavItem(id, direction) {
    const items = [...get().navItems];
    const index = items.findIndex((n) => n.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    set({ navItems: items });
  },

  resetNav() {
    set({ navItems: DEFAULT_NAV.map((n) => ({ ...n })) });
  },

  /* --------------------------- Saved jobs -------------------------- */
  toggleSaved(jobId) {
    const exists = get().savedJobIds.includes(jobId);
    set((s) => ({
      savedJobIds: exists ? s.savedJobIds.filter((id) => id !== jobId) : [...s.savedJobIds, jobId],
    }));
    return !exists;
  },

  clearSaved() {
    set({ savedJobIds: [] });
  },

  /* ----------------------------- Accounts -------------------------- */
  registerUser(input) {
    const email = input.email.trim().toLowerCase();
    const exists = get().users.some((u) => u.email.trim().toLowerCase() === email);
    if (exists) return { ok: false, error: 'An account with that email already exists.' };
    const now = new Date().toISOString();
    const user: User = {
      id: uid('usr'),
      name: input.name.trim(),
      email,
      passwordHash: input.passwordHash,
      role: 'user',
      profile: { headline: '', bio: '', location: '', phone: '', website: '', skills: [], avatarUrl: '' },
      portfolio: [],
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ users: [...s.users, user] }));
    return { ok: true, user };
  },

  updateUser(id, patch) {
    const existing = get().users.find((u) => u.id === id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const next: User = {
      ...existing,
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      profile: patch.profile
        ? {
            ...existing.profile,
            ...patch.profile,
            skills: patch.profile.skills ? cleanStrings(patch.profile.skills) : existing.profile.skills,
          }
        : existing.profile,
      updatedAt: now,
    };
    if (next.name.length < 2) return null;
    set((s) => ({ users: s.users.map((u) => (u.id === id ? next : u)) }));
    return next;
  },

  setUserRole(id, role) {
    const user = get().users.find((u) => u.id === id);
    if (!user) return { ok: false, error: 'Account not found.' };
    if (user.isCore) return { ok: false, error: 'The core admin account’s role can never be changed.' };
    if (user.role === role) return { ok: true };
    const now = new Date().toISOString();
    set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, role, updatedAt: now } : u)) }));
    return { ok: true };
  },

  setUserPassword(id, passwordHash) {
    const user = get().users.find((u) => u.id === id);
    if (!user) return { ok: false, error: 'Account not found.' };
    const now = new Date().toISOString();
    set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, passwordHash, updatedAt: now } : u)) }));
    return { ok: true };
  },

  deleteUser(id) {
    const user = get().users.find((u) => u.id === id);
    if (!user) return { ok: false, error: 'Account not found.' };
    if (user.isCore) return { ok: false, error: 'The core admin account cannot be deleted.' };
    set((s) => ({ users: s.users.filter((u) => u.id !== id) }));
    return { ok: true };
  },

  addPortfolioItem(userId, input) {
    const now = new Date().toISOString();
    const item: PortfolioItem = {
      id: uid('pf'),
      title: input.title.trim(),
      description: input.description.trim(),
      imageUrl: (input.imageUrl ?? '').trim(),
      link: (input.link ?? '').trim(),
      tags: cleanStrings(input.tags),
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({
      users: s.users.map((u) => (u.id === userId ? { ...u, portfolio: [item, ...u.portfolio], updatedAt: now } : u)),
    }));
    return item;
  },

  updatePortfolioItem(userId, itemId, input) {
    const user = get().users.find((u) => u.id === userId);
    const existing = user?.portfolio.find((p) => p.id === itemId);
    if (!user || !existing) return null;
    const now = new Date().toISOString();
    const next: PortfolioItem = {
      ...existing,
      title: input.title.trim(),
      description: input.description.trim(),
      imageUrl: (input.imageUrl ?? '').trim(),
      link: (input.link ?? '').trim(),
      tags: cleanStrings(input.tags),
      updatedAt: now,
    };
    set((s) => ({
      users: s.users.map((u) =>
        u.id === userId ? { ...u, portfolio: u.portfolio.map((p) => (p.id === itemId ? next : p)), updatedAt: now } : u,
      ),
    }));
    return next;
  },

  deletePortfolioItem(userId, itemId) {
    const now = new Date().toISOString();
    set((s) => ({
      users: s.users.map((u) =>
        u.id === userId ? { ...u, portfolio: u.portfolio.filter((p) => p.id !== itemId), updatedAt: now } : u,
      ),
    }));
  },

  /* ------------------------------ Data ----------------------------- */
  importSnapshot(snapshot) {
    set({ ...snapshot });
  },

  resetDemoData() {
    const demo = createSeedSnapshot();
    // Accounts are not demo content — keep them so nobody gets locked out.
    const users = get().users;
    set({ ...demo, users });
  },

  clearAllData() {
    set({
      jobs: [],
      companies: [],
      articles: [],
      customFields: [],
      applications: [],
      appearance: { ...DEFAULT_APPEARANCE },
      navItems: DEFAULT_NAV.map((n) => ({ ...n })),
      savedJobIds: [],
    });
  },

  reloadFromStorage() {
    const snapshot = readStoredSnapshot();
    if (!snapshot) return;
    // Applying a snapshot that came from another tab must not be written straight
    // back to localStorage — that would bump exportedAt and bounce between tabs.
    suppressPersist = true;
    try {
      set({ ...snapshot });
    } finally {
      suppressPersist = false;
    }
  },
}));

/* -------------------------------------------------------------------------- */
/*  Persistence side-effects                                                  */
/* -------------------------------------------------------------------------- */

function pickSnapshot(state: DB): DatabaseSnapshot {
  const snapshot = {} as Record<string, unknown>;
  for (const key of DATA_KEYS) snapshot[key] = state[key];
  return snapshot as unknown as DatabaseSnapshot;
}

if (typeof window !== 'undefined') {
  // First visit (or unreadable storage): persist the seeded workspace right away
  // so storage stats, backups, and other tabs all see the data the app renders.
  if (!boot.fromStorage) {
    writeSnapshot(pickSnapshot(useDB.getState()));
  }

  useDB.subscribe((state, prev) => {
    if (suppressPersist) return;
    const changed = DATA_KEYS.some((key) => state[key] !== prev[key]);
    if (changed) writeSnapshot(pickSnapshot(state));
  });

  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && event.newValue !== null) {
      useDB.getState().reloadFromStorage();
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Validation-aware helpers used by editor pages                             */
/* -------------------------------------------------------------------------- */

export function jobFormErrors(
  values: JobFormValues,
  ignoreId?: string | null,
): ReturnType<typeof validateJobForm> {
  const { jobs, companies } = useDB.getState();
  return validateJobForm(values, { jobs, companies, ignoreId });
}

export function companyFormErrors(values: CompanyFormValues, ignoreId?: string | null) {
  return validateCompanyForm(values, { companies: useDB.getState().companies, ignoreId });
}

export function articleFormErrors(values: ArticleFormValues, ignoreId?: string | null) {
  return validateArticleForm(values, { articles: useDB.getState().articles, ignoreId });
}

export function customFieldFormErrors(values: CustomFieldFormValues, ignoreId?: string | null) {
  return validateCustomFieldForm(values, { fields: useDB.getState().customFields, ignoreId });
}

export function navFormErrors(values: NavFormValues, ignoreId?: string | null) {
  return validateNavForm(values, { items: useDB.getState().navItems, ignoreId });
}

/** Produce a download-safe JSON backup of the whole database. */
export function buildExportJSON(): string {
  const state = useDB.getState();
  const envelope: ExportEnvelope = {
    app: APP_SIGNATURE,
    schemaVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    data: pickSnapshot(state),
  };
  return JSON.stringify(envelope, null, 2);
}

export function buildEmptySlug(existing: string[], label: string): string {
  return uniqueSlug(label, existing, 'item');
}
