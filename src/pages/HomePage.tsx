import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  FileText,
  MapPin,
  MonitorSmartphone,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { useDB } from '../lib/store';
import { useDocumentTitle } from '../lib/hooks';
import { buildJobFacets, companyFor, publishedJobs, sortByNewest } from '../lib/jobs';
import { formatSalaryCompact, formatNumber, pluralize, safeDate, timeAgo } from '../lib/utils';
import { jobCategoryVisual } from '../lib/visuals';
import { CompanyCard } from '../components/public/CompanyCard';
import { ArticleCard } from '../components/public/ArticleCard';
import { JobCard } from '../components/public/JobCard';
import { CompanyLogo } from '../components/ui/Media';
import { EmptyState, SectionHeading } from '../components/ui/Misc';

const POPULAR_SEARCHES = ['Frontend', 'Design', 'Data', 'Remote', 'Marketing'];

const STEPS = [
  {
    number: '01',
    icon: Search,
    title: 'Search with intent',
    description:
      'Narrow roles by category, work mode, experience, and location. Every listing you see is live and reviewed by the hiring team.',
  },
  {
    number: '02',
    icon: FileText,
    title: 'Apply in minutes',
    description:
      'Each employer defines a short application form. Fill it once, attach your resume name, and review everything before you submit.',
  },
  {
    number: '03',
    icon: Bookmark,
    title: 'Keep track as you go',
    description:
      'Save promising roles to your list and come back anytime. Applications land straight in the employer’s dashboard.',
  },
];

export function HomePage() {
  useDocumentTitle();
  const navigate = useNavigate();
  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const articles = useDB((s) => s.articles);
  const appearance = useDB((s) => s.appearance);
  const [query, setQuery] = useState('');

  const published = useMemo(() => publishedJobs(jobs), [jobs]);
  const publishedArticles = useMemo(
    () =>
      articles
        .filter((a) => a.status === 'published')
        .sort((a, b) => (safeDate(b.publishedAt)?.getTime() ?? 0) - (safeDate(a.publishedAt)?.getTime() ?? 0)),
    [articles],
  );

  const featuredJobs = useMemo(() => {
    const featured = sortByNewest(published.filter((j) => j.featured));
    return (featured.length > 0 ? featured : sortByNewest(published)).slice(0, 4);
  }, [published]);

  const heroJob = featuredJobs[0] ?? null;
  const heroCompany = heroJob ? companyFor(heroJob, companies) : null;

  const categories = useMemo(() => buildJobFacets(jobs).categories.slice(0, 8), [jobs]);

  const openRolesByCompany = useMemo(() => {
    const map = new Map<string, number>();
    for (const job of published) map.set(job.companyId, (map.get(job.companyId) ?? 0) + 1);
    return map;
  }, [published]);

  const hiringCompanies = useMemo(() => companies.filter((c) => (openRolesByCompany.get(c.id) ?? 0) > 0), [companies, openRolesByCompany]);

  const featuredCompanies = useMemo(() => {
    const pool = hiringCompanies.length > 0 ? hiringCompanies : companies;
    return [...pool]
      .sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          (openRolesByCompany.get(b.id) ?? 0) - (openRolesByCompany.get(a.id) ?? 0) ||
          a.name.localeCompare(b.name),
      )
      .slice(0, 4);
  }, [companies, hiringCompanies, openRolesByCompany]);

  const latestArticles = publishedArticles.slice(0, 3);
  const remoteCount = published.filter((j) => j.workMode === 'Remote').length;

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/jobs?q=${encodeURIComponent(q)}` : '/jobs');
  };

  const stats = [
    { icon: Briefcase, label: 'Open roles', value: published.length, caption: featuredJobs.length > 0 ? `${pluralize(published.filter((j) => j.featured).length, 'featured role')}` : 'Live right now' },
    { icon: Building2, label: 'Companies hiring', value: new Set(published.map((j) => j.companyId)).size, caption: 'Across Indonesia' },
    { icon: MonitorSmartphone, label: 'Remote-friendly roles', value: remoteCount, caption: 'Work from anywhere' },
    { icon: FileText, label: 'Career articles', value: publishedArticles.length, caption: 'Guides & insights' },
  ];

  return (
    <>
      {/* ------------------------------- Hero ------------------------------- */}
      <section className="bg-hero relative overflow-hidden">
        <div className="bg-grid-soft pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="container-page relative pb-12 pt-12 sm:pt-16 lg:pb-16 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div className="relative z-10">
              <p className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand-strong shadow-sm backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {appearance.heroEyebrow}
              </p>
              <h1 className="mt-5 text-balance text-[2.15rem] font-extrabold leading-[1.1] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.4rem]">
                {appearance.heroTitle}
              </h1>
              <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-slate-600 sm:text-[17px]">
                {appearance.heroSubtitle}
              </p>

              <form onSubmit={onSearch} className="mt-7 max-w-xl" role="search" aria-label="Search jobs">
                <div className="card flex flex-col gap-2 p-2 shadow-[0_20px_45px_-25px_rgba(15,23,42,0.35)] sm:flex-row sm:items-center">
                  <label htmlFor="hero-search" className="sr-only">
                    Search jobs
                  </label>
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5">
                    <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                    <input
                      id="hero-search"
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={appearance.heroSearchPlaceholder}
                      className="h-11 w-full min-w-0 border-0 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-400 focus-visible:outline-none"
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-lg shrink-0">
                    Search jobs
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-slate-500">Popular:</span>
                {POPULAR_SEARCHES.map((term) => (
                  <Link
                    key={term}
                    to={`/jobs?q=${encodeURIComponent(term)}`}
                    className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-[13px] font-medium text-slate-700 transition-colors hover:border-brand/40 hover:bg-brand-softer hover:text-brand-strong"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>

            {/* Hero visual composition */}
            <div className="relative z-10 mx-auto w-full max-w-[460px] px-1 pb-9 pt-5 sm:pb-10 sm:pt-14">
              <div
                className="absolute inset-x-4 inset-y-2 -z-0 rounded-[2.5rem] opacity-70 blur-2xl"
                style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand) 22%, transparent), color-mix(in srgb, var(--accent) 26%, transparent))' }}
                aria-hidden="true"
              />
              {heroJob && heroCompany ? (
                <>
                  <div className="card relative z-10 p-5 shadow-[0_34px_70px_-34px_rgba(15,23,42,0.45)] sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                        Actively hiring
                      </span>
                      <span className="badge badge-brand">Featured role</span>
                    </div>
                    <div className="mt-5 flex items-start gap-3.5">
                      <CompanyLogo company={heroCompany} size="lg" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-700">{heroCompany.name}</p>
                        <h2 className="mt-0.5 text-xl font-bold leading-snug text-slate-950">{heroJob.title}</h2>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      <span className="chip">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {heroJob.location}
                      </span>
                      <span className="chip">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {heroJob.type}
                      </span>
                      <span className="chip">
                        <MonitorSmartphone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {heroJob.workMode}
                      </span>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Salary range</p>
                        <p className="mt-0.5 truncate text-sm font-bold text-slate-900">
                          {formatSalaryCompact(heroJob) ?? 'Competitive salary'}
                        </p>
                      </div>
                      <Link to={`/jobs/${heroJob.slug}`} className="btn btn-primary btn-sm shrink-0">
                        View role
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">Posted {timeAgo(heroJob.postedAt)}</p>
                  </div>

                  <div className="absolute right-0 top-0 z-20 hidden items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.4)] backdrop-blur sm:flex">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Application sent</p>
                      <p className="text-[11px] text-slate-500">Just now</p>
                    </div>
                  </div>

                  <div className="absolute -bottom-1 -left-1 z-20 hidden items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.4)] backdrop-blur sm:flex">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-brand-strong">
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Interview scheduled</p>
                      <p className="text-[11px] text-slate-500">Thursday · 10:00 WIB</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="card relative z-10 p-6 text-center shadow-[0_34px_70px_-34px_rgba(15,23,42,0.45)] sm:p-8">
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
                    <Briefcase className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-lg font-bold text-slate-950">New roles are on the way</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    No open roles are published right now. Check back soon, or explore the employer studio to post the
                    first one.
                  </p>
                  <Link to="/admin/jobs/new" className="btn btn-primary btn-sm mt-4">
                    Post a job
                  </Link>
                </div>
              )}
            </div>
          </div>

          {appearance.showStats ? (
            <div className="card relative z-10 mt-10 grid grid-cols-2 gap-px overflow-hidden bg-slate-200/70 lg:mt-14 lg:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex flex-col items-start gap-3 bg-white p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-6">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-softer text-brand-strong sm:h-12 sm:w-12">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-[1.6rem] font-extrabold leading-none tracking-tight text-slate-950 sm:text-[1.75rem]">
                        {formatNumber(stat.value)}
                      </p>
                      <p className="mt-1.5 text-[13px] font-semibold leading-snug text-slate-800 sm:truncate">{stat.label}</p>
                      <p className="text-xs leading-snug text-slate-500 sm:truncate">{stat.caption}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      {/* --------------------------- Featured jobs --------------------------- */}
      <section className="section bg-white">
        <div className="container-page">
          <SectionHeading
            eyebrow="Hand-picked roles"
            title="Featured opportunities"
            description="Roles from teams that are actively hiring and ready to move quickly."
            action={
              <Link to="/jobs" className="btn btn-secondary">
                View all jobs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          {featuredJobs.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {featuredJobs.map((job) => (
                <JobCard key={job.id} job={job} company={companyFor(job, companies)} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Briefcase}
              title="No open roles right now"
              description="Companies are preparing their next openings. In the meantime, browse career resources or check back soon."
              action={
                <>
                  <Link to="/articles" className="btn btn-primary">
                    Read the Career Journal
                  </Link>
                  <Link to="/admin/jobs/new" className="btn btn-secondary">
                    Post a job
                  </Link>
                </>
              }
            />
          )}
        </div>
      </section>

      {/* ---------------------------- Categories ----------------------------- */}
      {categories.length > 0 ? (
        <section className="section bg-canvas">
          <div className="container-page">
            <SectionHeading
              eyebrow="Explore by category"
              title="Find the field where you’ll thrive"
              description="Browse live roles grouped by discipline — counts update automatically as jobs are published."
              action={
                <Link to="/jobs" className="btn btn-secondary">
                  Browse all roles
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => {
                const visual = jobCategoryVisual(category.name);
                const Icon = visual.icon;
                return (
                  <Link
                    key={category.name}
                    to={`/jobs?category=${encodeURIComponent(category.name)}`}
                    className="card card-hover group flex items-center gap-4 p-4 sm:p-5"
                  >
                    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${visual.tile}`}>
                      <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-slate-950 transition-colors group-hover:text-brand-strong">
                        {category.name}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-slate-500">
                        {pluralize(category.count, 'open role')}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-brand"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* --------------------------- How it works ---------------------------- */}
      <section className="section bg-white">
        <div className="container-page">
          <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <p className="eyebrow">Why {appearance.brandName}</p>
              <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-[2rem] sm:leading-[1.15]">
                A calmer, clearer way to find your next role.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
                No endless feeds or vague listings. Every role on {appearance.brandName} comes with clear expectations,
                transparent details, and a short application that respects your time.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  'Only published, live roles appear in search and listings.',
                  'Salary, work mode, and experience are shown up front.',
                  'Save roles and apply without creating an account.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[15px] text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link to="/jobs" className="btn btn-primary mt-7">
                Explore open roles
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-4">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.number} className="card flex items-start gap-4 p-5 sm:gap-5 sm:p-6">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-softer text-brand-strong">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-[1.05rem] font-bold text-slate-950">{step.title}</h3>
                        <span className="font-display text-sm font-extrabold tracking-widest text-slate-300" aria-hidden="true">
                          {step.number}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------- Featured companies ----------------------- */}
      {featuredCompanies.length > 0 ? (
        <section className="section bg-canvas">
          <div className="container-page">
            <SectionHeading
              eyebrow="Teams to know"
              title="Companies hiring right now"
              description="Explore profiles, culture, benefits, and every open role in one place."
              action={
                <Link to="/companies" className="btn btn-secondary">
                  All companies
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredCompanies.map((company) => (
                <CompanyCard key={company.id} company={company} openRoles={openRolesByCompany.get(company.id) ?? 0} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ------------------------------ Articles ----------------------------- */}
      {latestArticles.length > 0 ? (
        <section className="section bg-white">
          <div className="container-page">
            <SectionHeading
              eyebrow="Career Journal"
              title="Practical advice for every step"
              description="Resume tips, interview prep, and workplace insights written for the Indonesian job market."
              action={
                <Link to="/articles" className="btn btn-secondary">
                  Read all articles
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {latestArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------------------- Employer CTA --------------------------- */}
      <section className="pb-16 pt-2 sm:pb-20">
        <div className="container-page">
          <div className="bg-cta-band relative overflow-hidden rounded-[calc(var(--app-radius-card)+10px)] px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
            <div className="bg-grid-soft pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">For employers</p>
                <h2 className="mt-3 max-w-xl text-2xl font-bold leading-tight tracking-tight text-white sm:text-[2.1rem]">
                  Hiring great people shouldn’t feel like a second job.
                </h2>
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-300">
                  Publish a role in minutes, collect the details you actually need with custom application fields, and
                  keep your brand consistent across every page.
                </p>
              </div>
              <div className="flex flex-col gap-3 lg:items-end">
                <Link to="/admin/jobs/new" className="btn btn-accent btn-lg w-full sm:w-auto">
                  Post a job
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/admin"
                  className="btn btn-lg w-full border border-white/20 bg-white/10 text-white hover:bg-white/15 sm:w-auto"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  Open employer dashboard
                </Link>
                <p className="text-xs text-slate-400 lg:text-right">No account needed in this demo workspace.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
