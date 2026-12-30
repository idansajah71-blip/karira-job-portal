import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Briefcase, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useDB } from '../lib/store';
import { useDocumentTitle } from '../lib/hooks';
import {
  buildJobFacets,
  companyFor,
  filterJobs,
  type Facet,
  type JobFacets,
  type JobFilters,
  type JobSort,
} from '../lib/jobs';
import { cn, pluralize } from '../lib/utils';
import { JobCard } from '../components/public/JobCard';
import { Modal } from '../components/ui/Modal';
import { EmptyState, Pagination } from '../components/ui/Misc';

const PAGE_SIZE = 6;

function parseList(value: string | null): string[] {
  return (value ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseSort(value: string | null): JobSort {
  return value === 'salary' || value === 'closing' ? value : 'newest';
}

type ParamPatch = Partial<Record<'q' | 'category' | 'location' | 'type' | 'mode' | 'experience' | 'sort' | 'page', string | null>>;

/* -------------------------------------------------------------------------- */
/*  Filter panel                                                              */
/* -------------------------------------------------------------------------- */

function FilterGroup({
  legend,
  children,
}: {
  legend: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="border-b border-slate-100 py-4 first:pt-0 last:border-b-0 last:pb-0">
      <legend className="mb-2.5 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">{legend}</legend>
      {children}
    </fieldset>
  );
}

function RadioRow({
  name,
  checked,
  onChange,
  label,
  count,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  count?: number;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors',
        checked ? 'bg-brand-softer font-semibold text-brand-strong' : 'text-slate-700 hover:bg-slate-50',
      )}
    >
      <input type="radio" name={name} className="checkbox h-4 w-4" checked={checked} onChange={onChange} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined ? <span className="text-xs tabular-nums text-slate-400">{count}</span> : null}
    </label>
  );
}

function CheckRow({
  checked,
  onChange,
  label,
  count,
  disabled,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  count?: number;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        'flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors',
        disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:bg-slate-50',
        checked ? 'font-semibold text-slate-900' : 'text-slate-700',
      )}
    >
      <input
        type="checkbox"
        className="checkbox h-4 w-4"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined ? <span className="text-xs tabular-nums text-slate-400">{count}</span> : null}
    </label>
  );
}

function FilterPanel({
  facets,
  filters,
  onSet,
  onToggle,
  onClear,
  activeCount,
}: {
  facets: JobFacets;
  filters: JobFilters;
  onSet: (patch: ParamPatch) => void;
  onToggle: (key: 'type' | 'mode', value: string) => void;
  onClear: () => void;
  activeCount: number;
}) {
  const hasFilters = activeCount > 0;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-950">Filters</h2>
        {hasFilters ? (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-semibold text-brand transition-colors hover:text-brand-strong hover:underline underline-offset-4"
          >
            Clear all ({activeCount})
          </button>
        ) : null}
      </div>

      <FilterGroup legend="Category">
        <div className="space-y-0.5">
          <RadioRow
            name="filter-category"
            checked={!filters.category}
            onChange={() => onSet({ category: null })}
            label="All categories"
          />
          {facets.categories.map((facet) => (
            <RadioRow
              key={facet.name}
              name="filter-category"
              checked={filters.category === facet.name}
              onChange={() => onSet({ category: facet.name })}
              label={facet.name}
              count={facet.count}
            />
          ))}
          {filters.category && !facets.categories.some((f) => f.name === filters.category) ? (
            <RadioRow
              name="filter-category"
              checked
              onChange={() => onSet({ category: null })}
              label={filters.category}
              count={0}
            />
          ) : null}
        </div>
      </FilterGroup>

      <FilterGroup legend="Location">
        <label htmlFor="filter-location" className="sr-only">
          Location
        </label>
        <select
          id="filter-location"
          className="select select-sm"
          value={filters.location}
          onChange={(event) => onSet({ location: event.target.value || null })}
        >
          <option value="">All locations</option>
          {facets.locations.map((facet) => (
            <option key={facet.name} value={facet.name}>
              {facet.name} ({facet.count})
            </option>
          ))}
          {filters.location && !facets.locations.some((f) => f.name === filters.location) ? (
            <option value={filters.location}>{filters.location} (0)</option>
          ) : null}
        </select>
      </FilterGroup>

      <FilterGroup legend="Job type">
        <div className="space-y-0.5">
          {facets.types.map((facet) => (
            <CheckRow
              key={facet.name}
              checked={filters.types.includes(facet.name)}
              onChange={() => onToggle('type', facet.name)}
              label={facet.name}
              count={facet.count}
              disabled={facet.count === 0 && !filters.types.includes(facet.name)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup legend="Work mode">
        <div className="space-y-0.5">
          {facets.modes.map((facet) => (
            <CheckRow
              key={facet.name}
              checked={filters.modes.includes(facet.name)}
              onChange={() => onToggle('mode', facet.name)}
              label={facet.name}
              count={facet.count}
              disabled={facet.count === 0 && !filters.modes.includes(facet.name)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup legend="Experience">
        <label htmlFor="filter-experience" className="sr-only">
          Experience level
        </label>
        <select
          id="filter-experience"
          className="select select-sm"
          value={filters.experience}
          onChange={(event) => onSet({ experience: event.target.value || null })}
        >
          <option value="">Any experience</option>
          {facets.experiences.map((facet: Facet) => (
            <option key={facet.name} value={facet.name} disabled={facet.count === 0 && filters.experience !== facet.name}>
              {facet.name}
              {facet.count > 0 ? ` (${facet.count})` : ''}
            </option>
          ))}
        </select>
      </FilterGroup>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Jobs page                                                                 */
/* -------------------------------------------------------------------------- */

export function JobsPage() {
  useDocumentTitle('Browse jobs');
  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const filters = useMemo<JobFilters>(
    () => ({
      q: searchParams.get('q') ?? '',
      category: searchParams.get('category') ?? '',
      location: searchParams.get('location') ?? '',
      types: parseList(searchParams.get('type')),
      modes: parseList(searchParams.get('mode')),
      experience: searchParams.get('experience') ?? '',
      sort: parseSort(searchParams.get('sort')),
    }),
    [searchParams],
  );

  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);
  const [qInput, setQInput] = useState(filters.q);

  // Keep the text input in sync when the URL changes externally (e.g. header search).
  useEffect(() => {
    setQInput(filters.q);
  }, [filters.q]);

  const updateParams = useCallback(
    (patch: ParamPatch, replace = false) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === null || value === '' || value === undefined) next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  // Debounced keyword search -> URL.
  useEffect(() => {
    const trimmed = qInput.trim();
    if (trimmed === filters.q) return undefined;
    const timer = window.setTimeout(() => {
      updateParams({ q: trimmed || null, page: null }, true);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [qInput, filters.q, updateParams]);

  const facets = useMemo(() => buildJobFacets(jobs), [jobs]);
  const filtered = useMemo(() => filterJobs(jobs, companies, filters), [jobs, companies, filters]);
  const publishedCount = useMemo(() => jobs.filter((j) => j.status === 'published').length, [jobs]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(pageParam, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageJobs = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const activeFilterCount =
    (filters.category ? 1 : 0) +
    (filters.location ? 1 : 0) +
    filters.types.length +
    filters.modes.length +
    (filters.experience ? 1 : 0);

  const hasAnyFilter = activeFilterCount > 0 || filters.q.trim().length > 0;

  const onSet = (patch: ParamPatch) => updateParams({ ...patch, page: null });
  const onToggle = (key: 'type' | 'mode', value: string) => {
    const current = key === 'type' ? filters.types : filters.modes;
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    updateParams({ [key]: next.length > 0 ? next.join(',') : null, page: null });
  };
  const onClearAll = () => {
    setQInput('');
    updateParams({ q: null, category: null, location: null, type: null, mode: null, experience: null, page: null });
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    updateParams({ q: qInput.trim() || null, page: null });
  };

  const goToPage = (page: number) => {
    updateParams({ page: page <= 1 ? null : String(page) });
    window.requestAnimationFrame(() => {
      const top = resultsRef.current?.getBoundingClientRect().top ?? 0;
      window.scrollTo({ top: Math.max(0, window.scrollY + top - 88), behavior: 'smooth' });
    });
  };

  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (filters.q.trim()) {
    chips.push({ key: 'q', label: `“${filters.q.trim()}”`, onRemove: () => { setQInput(''); updateParams({ q: null, page: null }); } });
  }
  if (filters.category) chips.push({ key: 'category', label: filters.category, onRemove: () => onSet({ category: null }) });
  if (filters.location) chips.push({ key: 'location', label: filters.location, onRemove: () => onSet({ location: null }) });
  for (const type of filters.types) chips.push({ key: `type-${type}`, label: type, onRemove: () => onToggle('type', type) });
  for (const mode of filters.modes) chips.push({ key: `mode-${mode}`, label: mode, onRemove: () => onToggle('mode', mode) });
  if (filters.experience) chips.push({ key: 'experience', label: filters.experience, onRemove: () => onSet({ experience: null }) });

  const panelProps = { facets, filters, onSet, onToggle, onClear: onClearAll, activeCount: activeFilterCount };

  return (
    <>
      {/* Page header */}
      <section className="border-b border-slate-200/80 bg-slate-50/70">
        <div className="container-page py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
            <ol className="flex items-center gap-1.5">
              <li>
                <Link to="/" className="transition-colors hover:text-slate-900">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-slate-800">
                Jobs
              </li>
            </ol>
          </nav>
          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Explore open roles</h1>
              <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600" aria-live="polite">
                {publishedCount > 0
                  ? `${pluralize(publishedCount, 'live role')} from ${pluralize(new Set(jobs.filter((j) => j.status === 'published').map((j) => j.companyId)).size, 'hiring team')}. Filter by what matters to you.`
                  : 'New roles will appear here as soon as they are published.'}
              </p>
            </div>
            <form onSubmit={submitSearch} role="search" aria-label="Search jobs" className="w-full lg:max-w-md">
              <div className="card flex items-center gap-2 p-1.5">
                <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <label htmlFor="jobs-search" className="sr-only">
                  Search jobs by title, skill, or company
                </label>
                <input
                  id="jobs-search"
                  type="search"
                  value={qInput}
                  onChange={(event) => setQInput(event.target.value)}
                  placeholder="Search title, skill, or company"
                  className="h-10 w-full min-w-0 border-0 bg-transparent px-1 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus-visible:outline-none"
                />
                {qInput ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQInput('');
                      updateParams({ q: null, page: null });
                    }}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
                <button type="submit" className="btn btn-primary btn-sm shrink-0">
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Results */}
      <div className="container-page py-8 lg:py-10">
        <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="hidden lg:block" aria-label="Job filters">
            <div className="card sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto p-5">
              <FilterPanel {...panelProps} />
            </div>
          </aside>

          <div ref={resultsRef} className="min-w-0 scroll-mt-24">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600" aria-live="polite">
                {filtered.length > 0 ? (
                  <>
                    Showing <span className="font-semibold text-slate-900">{startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, filtered.length)}</span> of{' '}
                    <span className="font-semibold text-slate-900">{filtered.length}</span>{' '}
                    {filtered.length === 1 ? 'role' : 'roles'}
                  </>
                ) : (
                  'No roles found'
                )}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="btn btn-secondary btn-sm lg:hidden"
                  aria-haspopup="dialog"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Filters
                  {activeFilterCount > 0 ? (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-brand-contrast">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>
                <label htmlFor="jobs-sort" className="sr-only">
                  Sort jobs
                </label>
                <select
                  id="jobs-sort"
                  className="select select-sm w-auto min-w-[168px]"
                  value={filters.sort}
                  onChange={(event) => updateParams({ sort: event.target.value === 'newest' ? null : event.target.value, page: null })}
                >
                  <option value="newest">Newest first</option>
                  <option value="salary">Highest salary</option>
                  <option value="closing">Closing soon</option>
                </select>
              </div>
            </div>

            {chips.length > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {chips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand-softer py-1 pl-3 pr-1.5 text-xs font-semibold text-brand-strong transition-colors hover:border-brand/40"
                    aria-label={`Remove filter ${chip.label}`}
                  >
                    <span className="max-w-[180px] truncate">{chip.label}</span>
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-white/70">
                      <X className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onClearAll}
                  className="text-xs font-semibold text-slate-500 underline-offset-4 transition-colors hover:text-slate-900 hover:underline"
                >
                  Clear all
                </button>
              </div>
            ) : null}

            {pageJobs.length > 0 ? (
              <>
                <div className="mt-5 grid gap-4 xl:grid-cols-2">
                  {pageJobs.map((job) => (
                    <JobCard key={job.id} job={job} company={companyFor(job, companies)} />
                  ))}
                </div>
                <Pagination page={currentPage} totalPages={totalPages} onChange={goToPage} className="mt-8" />
              </>
            ) : (
              <div className="mt-5">
                {publishedCount === 0 ? (
                  <EmptyState
                    icon={Briefcase}
                    title="No open roles yet"
                    description="Companies haven't published any roles yet. Check back soon, or explore the Career Journal while you wait."
                    action={
                      <>
                        <Link to="/articles" className="btn btn-primary">
                          Read career articles
                        </Link>
                        <Link to="/companies" className="btn btn-secondary">
                          Browse companies
                        </Link>
                      </>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={SearchX}
                    title="No roles match your filters"
                    description="Try a broader keyword, remove a filter, or explore a different category — new roles are added regularly."
                    action={
                      <>
                        <button type="button" className="btn btn-primary" onClick={onClearAll}>
                          Clear all filters
                        </button>
                        <Link to="/articles" className="btn btn-secondary">
                          Career tips
                        </Link>
                      </>
                    }
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter jobs"
        description="Refine roles by category, location, and work style."
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={onClearAll} disabled={!hasAnyFilter}>
              Clear all
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setMobileFiltersOpen(false)}>
              Show {filtered.length} {filtered.length === 1 ? 'role' : 'roles'}
            </button>
          </>
        }
      >
        <FilterPanel {...panelProps} />
      </Modal>
    </>
  );
}
