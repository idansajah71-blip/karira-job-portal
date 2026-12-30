import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Compass,
  DatabaseBackup,
  Inbox,
  ListChecks,
  Newspaper,
  Palette,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { companyFor } from '../../lib/jobs';
import { initials, pluralize, safeDate, timeAgo } from '../../lib/utils';
import { APPLICATION_STATUSES, JOB_STATUSES } from '../../types';
import { CompanyLogo } from '../../components/ui/Media';
import {
  AdminPageHeader,
  APPLICATION_STATUS_META,
  ApplicationStatusBadge,
  JobStatusBadge,
} from '../../components/ui/Misc';

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const articles = useDB((s) => s.articles);
  const applications = useDB((s) => s.applications);
  const brandName = useDB((s) => s.appearance.brandName);

  const publishedJobs = useMemo(() => jobs.filter((j) => j.status === 'published'), [jobs]);
  const draftJobs = useMemo(() => jobs.filter((j) => j.status === 'draft'), [jobs]);
  const archivedJobs = useMemo(() => jobs.filter((j) => j.status === 'archived'), [jobs]);
  const publishedArticles = useMemo(() => articles.filter((a) => a.status === 'published'), [articles]);
  const draftArticles = useMemo(() => articles.filter((a) => a.status === 'draft'), [articles]);
  const newApplications = useMemo(() => applications.filter((a) => a.status === 'new'), [applications]);

  const sortedApplications = useMemo(
    () =>
      [...applications].sort(
        (a, b) => (safeDate(b.submittedAt)?.getTime() ?? 0) - (safeDate(a.submittedAt)?.getTime() ?? 0),
      ),
    [applications],
  );
  const sortedJobs = useMemo(
    () =>
      [...jobs].sort((a, b) => (safeDate(b.updatedAt)?.getTime() ?? 0) - (safeDate(a.updatedAt)?.getTime() ?? 0)),
    [jobs],
  );

  const isFresh = jobs.length === 0 && companies.length === 0 && articles.length === 0 && applications.length === 0;
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const stats = [
    {
      label: 'Published jobs',
      value: publishedJobs.length,
      sub: `${draftJobs.length} draft${draftJobs.length === 1 ? '' : 's'} · ${archivedJobs.length} archived`,
      icon: Briefcase,
      tone: 'bg-brand-soft text-brand-strong',
      to: '/admin/jobs',
      linkLabel: 'Manage jobs',
    },
    {
      label: 'Applications',
      value: applications.length,
      sub: newApplications.length > 0 ? `${newApplications.length} new to review` : 'Nothing new right now',
      icon: Inbox,
      tone: 'bg-emerald-50 text-emerald-600',
      to: '/admin/applications',
      linkLabel: 'Review applications',
    },
    {
      label: 'Companies',
      value: companies.length,
      sub: `${companies.filter((c) => c.featured).length} featured on the homepage`,
      icon: Building2,
      tone: 'bg-violet-50 text-violet-600',
      to: '/admin/companies',
      linkLabel: 'Manage companies',
    },
    {
      label: 'Journal articles',
      value: publishedArticles.length,
      sub: `${draftArticles.length} draft${draftArticles.length === 1 ? '' : 's'} in progress`,
      icon: Newspaper,
      tone: 'bg-amber-50 text-amber-700',
      to: '/admin/articles',
      linkLabel: 'Manage articles',
    },
  ];

  const shortcuts = [
    { to: '/admin/appearance', label: 'Customize appearance', description: 'Colors, hero, branding', icon: Palette },
    { to: '/admin/navigation', label: 'Edit navigation', description: 'Header links & order', icon: Compass },
    { to: '/admin/custom-fields', label: 'Application form', description: 'Fields candidates fill in', icon: ListChecks },
    { to: '/admin/data', label: 'Export & backup', description: 'Download or import JSON', icon: DatabaseBackup },
  ];

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description={
          <>
            Welcome back. Here’s what’s happening across <span className="font-semibold text-slate-800">{brandName}</span>.{' '}
            <span className="whitespace-nowrap text-slate-500">{today}</span>
          </>
        }
        actions={
          <>
            <Link to="/" className="btn btn-secondary">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              View public site
            </Link>
            <Link to="/admin/jobs/new" className="btn btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Post a job
            </Link>
          </>
        }
      />

      {isFresh ? (
        <div className="mb-6 flex flex-col gap-4 rounded-[var(--app-radius-card)] border border-brand/20 bg-brand-softer p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-brand-strong shadow-sm">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold text-slate-950">Your workspace is empty</p>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">
                Add a company and publish your first role to bring the public site to life — or restore the original
                demo content anytime from Data &amp; backup.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link to="/admin/companies?new=1" className="btn btn-primary btn-sm">
              Add a company
            </Link>
            <Link to="/admin/data" className="btn btn-secondary btn-sm">
              Restore demo content
            </Link>
          </div>
        </div>
      ) : null}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <span className={`grid h-11 w-11 place-items-center rounded-2xl ${stat.tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <Link
                  to={stat.to}
                  className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  aria-label={stat.linkLabel}
                >
                  View
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-4 font-display text-3xl font-extrabold leading-none tracking-tight text-slate-950">
                {stat.value}
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-800">{stat.label}</p>
              <p className="mt-0.5 text-xs text-slate-500">{stat.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Pipeline */}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-950">Applications by status</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {applications.length > 0 ? `${pluralize(applications.length, 'application')} in your pipeline` : 'Your hiring pipeline at a glance'}
              </p>
            </div>
            <Link to="/admin/applications" className="btn btn-secondary btn-sm shrink-0">
              Open
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {applications.length > 0 ? (
            <div className="mt-5 space-y-4">
              {APPLICATION_STATUSES.map((status) => {
                const meta = APPLICATION_STATUS_META[status];
                const count = applications.filter((a) => a.status === status).length;
                const percent = Math.round((count / applications.length) * 100);
                return (
                  <div key={status}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                        <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
                        {meta.label}
                      </span>
                      <span className="tabular-nums text-slate-500">
                        <span className="font-semibold text-slate-900">{count}</span> · {percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${meta.bar}`} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center">
              <p className="text-sm font-semibold text-slate-800">No applications yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-600">
                When candidates apply through your published job pages, they’ll land here for review.
              </p>
              <Link to="/jobs" className="btn btn-secondary btn-sm mt-4">
                Open public job listings
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-950">Jobs by status</h2>
            <div className="mt-4 space-y-3.5">
              {JOB_STATUSES.map((status) => {
                const count = jobs.filter((j) => j.status === status).length;
                const percent = jobs.length > 0 ? Math.round((count / jobs.length) * 100) : 0;
                return (
                  <div key={status} className="flex items-center gap-3">
                    <JobStatusBadge status={status} className="w-[92px] justify-center" />
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${status === 'published' ? 'bg-emerald-500' : status === 'draft' ? 'bg-slate-400' : 'bg-amber-500'}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="w-7 text-right text-sm font-semibold tabular-nums text-slate-900">{count}</span>
                  </div>
                );
              })}
            </div>
            {jobs.length === 0 ? <p className="mt-3 text-xs text-slate-500">No jobs have been created yet.</p> : null}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-950">Shortcuts</h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {shortcuts.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-brand/40 hover:bg-brand-softer"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold text-slate-900 group-hover:text-brand-strong">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">{item.description}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Recent activity */}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-950">Recent applications</h2>
            <Link to="/admin/applications" className="text-sm font-semibold text-brand hover:text-brand-strong hover:underline underline-offset-4">
              View all
            </Link>
          </div>
          {sortedApplications.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {sortedApplications.slice(0, 5).map((application) => (
                <li key={application.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-strong"
                    aria-hidden="true"
                  >
                    {initials(application.applicantName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{application.applicantName}</p>
                    <p className="truncate text-xs text-slate-500">
                      {application.jobTitle}
                      {application.companyName ? ` · ${application.companyName}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <ApplicationStatusBadge status={application.status} />
                    <span className="text-[11px] text-slate-400">{timeAgo(application.submittedAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No applications have been submitted yet.</p>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-950">Recently updated jobs</h2>
            <Link to="/admin/jobs" className="text-sm font-semibold text-brand hover:text-brand-strong hover:underline underline-offset-4">
              View all
            </Link>
          </div>
          {sortedJobs.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {sortedJobs.slice(0, 5).map((job) => (
                <li key={job.id} className="flex items-center gap-3 px-5 py-3">
                  <CompanyLogo company={companyFor(job, companies)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/admin/jobs/${job.id}/edit`}
                      className="block truncate text-sm font-semibold text-slate-900 transition-colors hover:text-brand-strong"
                    >
                      {job.title}
                    </Link>
                    <p className="truncate text-xs text-slate-500">
                      {companyFor(job, companies).name} · updated {timeAgo(job.updatedAt)}
                    </p>
                  </div>
                  <JobStatusBadge status={job.status} className="shrink-0" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No jobs have been created yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
