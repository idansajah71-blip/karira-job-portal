import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Search, SearchX, X } from 'lucide-react';
import { useDB } from '../lib/store';
import { useDocumentTitle } from '../lib/hooks';
import { pluralize } from '../lib/utils';
import { CompanyCard } from '../components/public/CompanyCard';
import { EmptyState } from '../components/ui/Misc';

export function CompaniesPage() {
  useDocumentTitle('Companies');
  const companies = useDB((s) => s.companies);
  const jobs = useDB((s) => s.jobs);
  const brandName = useDB((s) => s.appearance.brandName);
  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState('');

  const openByCompany = useMemo(() => {
    const map = new Map<string, number>();
    for (const job of jobs) {
      if (job.status !== 'published') continue;
      map.set(job.companyId, (map.get(job.companyId) ?? 0) + 1);
    }
    return map;
  }, [jobs]);

  const totalOpen = useMemo(
    () => jobs.filter((j) => j.status === 'published' && companies.some((c) => c.id === j.companyId)).length,
    [jobs, companies],
  );

  const industries = useMemo(
    () => Array.from(new Set(companies.map((c) => c.industry.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [companies],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return companies
      .filter((company) => {
        if (industry && company.industry !== industry) return false;
        if (!needle) return true;
        return [company.name, company.industry, company.location, company.about].join(' ').toLowerCase().includes(needle);
      })
      .sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          (openByCompany.get(b.id) ?? 0) - (openByCompany.get(a.id) ?? 0) ||
          a.name.localeCompare(b.name),
      );
  }, [companies, industry, query, openByCompany]);

  const hasFilters = query.trim().length > 0 || industry !== '';
  const clear = () => {
    setQuery('');
    setIndustry('');
  };

  return (
    <>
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
                Companies
              </li>
            </ol>
          </nav>
          <div className="mt-4 max-w-2xl">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Companies hiring on {brandName}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
              {pluralize(companies.length, 'company', 'companies')} with {pluralize(totalOpen, 'open role')} right now.
              Explore their mission, culture, and benefits before you apply.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="card flex w-full max-w-md items-center gap-2 p-1.5">
              <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <label htmlFor="companies-search" className="sr-only">
                Search companies
              </label>
              <input
                id="companies-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, industry, or city"
                className="h-10 w-full min-w-0 border-0 bg-transparent px-1 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus-visible:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Clear company search"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <label htmlFor="companies-industry" className="sr-only">
              Filter by industry
            </label>
            <select
              id="companies-industry"
              className="select w-full sm:w-56"
              value={industry}
              onChange={(event) => setIndustry(event.target.value)}
            >
              <option value="">All industries</option>
              {industries.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              {industry && !industries.includes(industry) ? <option value={industry}>{industry}</option> : null}
            </select>
          </div>
        </div>
      </section>

      <div className="container-page py-8 lg:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600" aria-live="polite">
            Showing <span className="font-semibold text-slate-900">{filtered.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{companies.length}</span>{' '}
            {companies.length === 1 ? 'company' : 'companies'}
          </p>
          {hasFilters ? (
            <button type="button" onClick={clear} className="btn btn-ghost btn-sm">
              <X className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>

        {filtered.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((company) => (
              <CompanyCard key={company.id} company={company} openRoles={openByCompany.get(company.id) ?? 0} />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No companies yet"
            description="Company profiles will appear here as soon as they are added in the employer studio."
            action={
              <Link to="/admin/companies" className="btn btn-primary">
                Add a company
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="No companies match your search"
            description="Try a different keyword or clear the industry filter to see all hiring teams."
            action={
              <button type="button" className="btn btn-primary" onClick={clear}>
                Clear filters
              </button>
            }
          />
        )}
      </div>
    </>
  );
}
