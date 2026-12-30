import {
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  WORK_MODES,
  type Company,
  type Job,
  type JobStatus,
} from '../types';
import { closingInfo, safeDate } from './utils';

export function cleanStrings(items: string[]): string[] {
  return items.map((s) => s.trim()).filter(Boolean);
}

/** Drop a closing date that is already in the past when a job is published. */
export function clampClosedDate(closingAt: string | null | undefined, status: JobStatus): string | null {
  if (!closingAt) return null;
  if (status === 'published') {
    const info = closingInfo(closingAt);
    if (!info || info.tone === 'closed') return null;
  }
  return closingAt;
}

export function fallbackCompany(id: string): Company {
  return {
    id,
    name: 'Confidential Company',
    slug: '',
    industry: 'Confidential',
    location: 'Indonesia',
    size: '',
    about: 'This company profile is not available.',
    culture: [],
    benefits: [],
    brandColor: '#475569',
    featured: false,
    createdAt: '',
    updatedAt: '',
  };
}

export function companyFor(job: Pick<Job, 'companyId'>, companies: Company[]): Company {
  return companies.find((c) => c.id === job.companyId) ?? fallbackCompany(job.companyId);
}

export function publishedJobs(jobs: Job[]): Job[] {
  return jobs.filter((j) => j.status === 'published');
}

export function sortByNewest(jobs: Job[]): Job[] {
  return [...jobs].sort((a, b) => (safeDate(b.postedAt)?.getTime() ?? 0) - (safeDate(a.postedAt)?.getTime() ?? 0));
}

function monthlySalaryScore(job: Job): number {
  const amount = job.salaryMax && job.salaryMax > 0 ? job.salaryMax : job.salaryMin && job.salaryMin > 0 ? job.salaryMin : 0;
  if (!amount) return 0;
  let monthly = amount;
  if (job.salaryPeriod === 'year') monthly = amount / 12;
  else if (job.salaryPeriod === 'hour') monthly = amount * 160;
  else if (job.salaryPeriod === 'project') monthly = amount * 0.5;
  if (job.currency === 'USD') monthly *= 16000;
  else if (job.currency === 'SGD') monthly *= 12000;
  return monthly;
}

export type JobSort = 'newest' | 'salary' | 'closing';

export interface JobFilters {
  q: string;
  category: string;
  location: string;
  types: string[];
  modes: string[];
  experience: string;
  sort: JobSort;
}

export const EMPTY_JOB_FILTERS: JobFilters = {
  q: '',
  category: '',
  location: '',
  types: [],
  modes: [],
  experience: '',
  sort: 'newest',
};

export function matchesQuery(job: Job, companyName: string, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    job.title,
    job.category,
    job.location,
    job.summary,
    job.description,
    job.type,
    job.workMode,
    job.experience,
    companyName,
    ...job.skills,
  ]
    .join(' ')
    .toLowerCase();
  return needle
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

export function filterJobs(jobs: Job[], companies: Company[], filters: JobFilters): Job[] {
  const companyNames = new Map(companies.map((c) => [c.id, c.name]));
  const filtered = jobs.filter((job) => {
    if (job.status !== 'published') return false;
    if (filters.category && job.category !== filters.category) return false;
    if (filters.location && job.location !== filters.location) return false;
    if (filters.types.length > 0 && !filters.types.includes(job.type)) return false;
    if (filters.modes.length > 0 && !filters.modes.includes(job.workMode)) return false;
    if (filters.experience && job.experience !== filters.experience) return false;
    return matchesQuery(job, companyNames.get(job.companyId) ?? '', filters.q);
  });

  if (filters.sort === 'salary') {
    return [...filtered].sort((a, b) => monthlySalaryScore(b) - monthlySalaryScore(a) || (safeDate(b.postedAt)?.getTime() ?? 0) - (safeDate(a.postedAt)?.getTime() ?? 0));
  }
  if (filters.sort === 'closing') {
    return [...filtered].sort((a, b) => {
      const ta = safeDate(a.closingAt)?.getTime();
      const tb = safeDate(b.closingAt)?.getTime();
      if (ta && tb) return ta - tb;
      if (ta) return -1;
      if (tb) return 1;
      return (safeDate(b.postedAt)?.getTime() ?? 0) - (safeDate(a.postedAt)?.getTime() ?? 0);
    });
  }
  return sortByNewest(filtered);
}

export interface Facet {
  name: string;
  count: number;
}

export interface JobFacets {
  categories: Facet[];
  locations: Facet[];
  types: Facet[];
  modes: Facet[];
  experiences: Facet[];
}

function countValues(jobs: Job[], pick: (job: Job) => string, order?: readonly string[]): Facet[] {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    const value = pick(job);
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  if (order) {
    return order.map((name) => ({ name, count: counts.get(name) ?? 0 }));
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function buildJobFacets(jobs: Job[]): JobFacets {
  const live = jobs.filter((j) => j.status === 'published');
  return {
    categories: countValues(live, (j) => j.category),
    locations: countValues(live, (j) => j.location),
    types: countValues(live, (j) => j.type, JOB_TYPES),
    modes: countValues(live, (j) => j.workMode, WORK_MODES),
    experiences: countValues(live, (j) => j.experience, EXPERIENCE_LEVELS),
  };
}

/** Distinct category names from all jobs, sorted alphabetically (used by admin pickers). */
export function allCategories(jobs: Job[]): string[] {
  return Array.from(new Set(jobs.map((j) => j.category).filter(Boolean))).sort((a, b) => a.localeCompare(b));
}

export function similarJobs(job: Job, jobs: Job[], _companies: Company[], limit = 3): Job[] {
  const live = publishedJobs(jobs).filter((j) => j.id !== job.id);
  const scored = live.map((candidate) => {
    let score = 0;
    if (candidate.category === job.category) score += 4;
    if (candidate.companyId === job.companyId) score += 2;
    if (candidate.workMode === job.workMode) score += 1;
    if (candidate.experience === job.experience) score += 1;
    const shared = candidate.skills.filter((s) => job.skills.some((k) => k.toLowerCase() === s.toLowerCase())).length;
    score += shared;
    return { candidate, score };
  });
  // Prefer higher overlap scores, then fresher postings.
  return scored
    .sort(
      (a, b) =>
        b.score - a.score ||
        (safeDate(b.candidate.postedAt)?.getTime() ?? 0) - (safeDate(a.candidate.postedAt)?.getTime() ?? 0),
    )
    .slice(0, limit)
    .map((s) => s.candidate);
}
