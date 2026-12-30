import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  Briefcase,
  Copy,
  ExternalLink,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { jobToFormValues } from '../../lib/forms';
import { validateJobForm } from '../../lib/validation';
import { allCategories, companyFor } from '../../lib/jobs';
import { closingInfo, formatDate, pluralize, safeDate, timeAgo } from '../../lib/utils';
import { JOB_STATUSES, type Job, type JobStatus } from '../../types';
import { ActionMenu, type ActionMenuItem } from '../../components/ui/ActionMenu';
import { ConfirmDialog } from '../../components/ui/Modal';
import { CompanyLogo } from '../../components/ui/Media';
import { AdminPageHeader, EmptyState, JobStatusBadge, JOB_STATUS_META } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

type StatusTab = 'all' | JobStatus;

export function AdminJobsPage() {
  useDocumentTitle('Jobs · Employer studio');
  const navigate = useNavigate();
  const toast = useToast();
  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const applications = useDB((s) => s.applications);
  const duplicateJob = useDB((s) => s.duplicateJob);
  const setJobStatus = useDB((s) => s.setJobStatus);
  const deleteJob = useDB((s) => s.deleteJob);

  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [category, setCategory] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Job | null>(null);

  const counts = useMemo(() => {
    const map: Record<StatusTab, number> = { all: jobs.length, published: 0, draft: 0, archived: 0 };
    for (const job of jobs) map[job.status] += 1;
    return map;
  }, [jobs]);

  const categories = useMemo(() => allCategories(jobs), [jobs]);

  const appCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const app of applications) map.set(app.jobId, (map.get(app.jobId) ?? 0) + 1);
    return map;
  }, [applications]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return jobs
      .filter((job) => {
        if (statusTab !== 'all' && job.status !== statusTab) return false;
        if (category && job.category !== category) return false;
        if (!needle) return true;
        const companyName = companyFor(job, companies).name;
        return [job.title, job.category, job.location, job.slug, companyName, job.type, job.workMode]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => (safeDate(b.updatedAt)?.getTime() ?? 0) - (safeDate(a.updatedAt)?.getTime() ?? 0));
  }, [jobs, companies, statusTab, category, search]);

  const hasFilters = search.trim().length > 0 || statusTab !== 'all' || category !== '';
  const clearFilters = () => {
    setSearch('');
    setStatusTab('all');
    setCategory('');
  };

  const publishJob = (job: Job) => {
    const errors = validateJobForm(jobToFormValues(job), { jobs, companies, ignoreId: job.id });
    const messages = Object.values(errors);
    if (messages.length > 0) {
      toast.error('This job isn’t ready to publish yet', `${messages[0]} Open the job editor to fix ${messages.length === 1 ? 'it' : `${messages.length} issues`}.`);
      return;
    }
    setJobStatus(job.id, 'published');
    toast.success('Job published', `“${job.title}” is now live on the public site.`);
  };

  const unpublishJob = (job: Job) => {
    setJobStatus(job.id, 'draft');
    toast.info('Job unpublished', `“${job.title}” is now a draft and hidden from the public site.`);
  };

  const archiveJob = (job: Job) => {
    setJobStatus(job.id, 'archived');
    toast.info('Job archived', `“${job.title}” was removed from public listings. Its page now shows a closed notice.`);
  };

  const restoreJob = (job: Job) => {
    setJobStatus(job.id, 'draft');
    toast.success('Job restored as draft', `“${job.title}” is back in your drafts — publish it when you’re ready.`);
  };

  const duplicate = (job: Job) => {
    const copy = duplicateJob(job.id);
    if (copy) toast.success('Job duplicated', `“${copy.title}” was created as a draft.`);
    else toast.error('Could not duplicate job', 'The job may have been removed. Refresh and try again.');
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const title = deleteTarget.title;
    deleteJob(deleteTarget.id);
    setDeleteTarget(null);
    toast.success('Job deleted', `“${title}” and its saved-job links were removed.`);
  };

  const menuItems = (job: Job): ActionMenuItem[] => {
    const items: ActionMenuItem[] = [
      { label: 'Edit job', icon: Pencil, onSelect: () => navigate(`/admin/jobs/${job.id}/edit`) },
    ];
    if (job.status === 'published') {
      items.push({
        label: 'View public page',
        icon: ExternalLink,
        onSelect: () => window.open(`/jobs/${job.slug}`, '_blank', 'noopener,noreferrer'),
      });
    }
    items.push({ label: 'Duplicate job', icon: Copy, onSelect: () => duplicate(job) });
    if (job.status === 'published') {
      items.push({ label: 'Unpublish to draft', icon: EyeOff, onSelect: () => unpublishJob(job) });
    } else {
      items.push({
        label: job.status === 'archived' ? 'Re-publish job' : 'Publish job',
        icon: Send,
        onSelect: () => publishJob(job),
      });
    }
    if (job.status === 'archived') {
      items.push({ label: 'Restore as draft', icon: RotateCcw, onSelect: () => restoreJob(job) });
    } else {
      items.push({ label: 'Archive job', icon: Archive, onSelect: () => archiveJob(job) });
    }
    items.push({
      label: 'Delete job',
      icon: Trash2,
      tone: 'danger',
      separatorBefore: true,
      onSelect: () => setDeleteTarget(job),
    });
    return items;
  };

  const postedSubline = (job: Job): string => {
    if (job.status === 'published') {
      const closing = closingInfo(job.closingAt);
      if (closing?.tone === 'soon') return closing.label;
      if (closing?.tone === 'closed') return 'Closing date passed';
    }
    return `Updated ${timeAgo(job.updatedAt)}`;
  };

  const tabs: Array<{ value: StatusTab; label: string }> = [
    { value: 'all', label: 'All jobs' },
    ...JOB_STATUSES.map((status) => ({ value: status as StatusTab, label: JOB_STATUS_META[status].label })),
  ];

  return (
    <>
      <AdminPageHeader
        title="Jobs"
        description="Create, edit, publish, and archive job postings. Only published jobs appear on the public site."
        actions={
          <Link to="/admin/jobs/new" className="btn btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Post a job
          </Link>
        }
      />

      <div className="card mb-5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <label htmlFor="admin-jobs-search" className="sr-only">
              Search jobs
            </label>
            <input
              id="admin-jobs-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, company, category, or slug"
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2.5">
            <label htmlFor="admin-jobs-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="admin-jobs-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="select w-full md:w-56"
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              {category && !categories.includes(category) ? <option value={category}>{category}</option> : null}
            </select>
            {hasFilters ? (
              <button type="button" onClick={clearFilters} className="btn btn-ghost btn-sm shrink-0">
                <X className="h-4 w-4" aria-hidden="true" />
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter jobs by status">
          {tabs.map((tab) => {
            const active = statusTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusTab(tab.value)}
                aria-pressed={active}
                className={
                  active
                    ? 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900 px-3.5 py-1.5 text-[13px] font-semibold text-white transition-colors'
                    : 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-100 px-3.5 py-1.5 text-[13px] font-semibold text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900'
                }
              >
                {tab.label}
                <span
                  className={
                    active
                      ? 'rounded-full bg-white/15 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white'
                      : 'rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold leading-none text-slate-500'
                  }
                >
                  {counts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs yet"
          description="Post your first role to start collecting applications. You can save it as a draft and publish when it’s ready."
          action={
            <Link to="/admin/jobs/new" className="btn btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Post your first job
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No jobs match your filters"
          description="Try a different keyword, category, or status tab — or clear the filters to see every job."
          action={
            <button type="button" className="btn btn-primary" onClick={clearFilters}>
              Clear filters
            </button>
          }
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-600" aria-live="polite">
            Showing <span className="font-semibold text-slate-900">{filtered.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{jobs.length}</span> {jobs.length === 1 ? 'job' : 'jobs'}
          </p>

          <div className="card overflow-hidden">
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[880px] text-left">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th scope="col" className="table-th">Role</th>
                    <th scope="col" className="table-th">Company</th>
                    <th scope="col" className="table-th">Status</th>
                    <th scope="col" className="table-th">Posted</th>
                    <th scope="col" className="table-th">Applicants</th>
                    <th scope="col" className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((job) => {
                    const company = companyFor(job, companies);
                    const apps = appCounts.get(job.id) ?? 0;
                    return (
                      <tr key={job.id} className="transition-colors hover:bg-slate-50/60">
                        <td className="table-td max-w-[320px]">
                          <div className="flex items-center gap-1.5">
                            <Link
                              to={`/admin/jobs/${job.id}/edit`}
                              className="truncate font-semibold text-slate-950 transition-colors hover:text-brand-strong"
                            >
                              {job.title}
                            </Link>
                            {job.featured ? (
                              <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured job" />
                            ) : null}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {job.category} · {job.location} · {job.type}
                          </p>
                        </td>
                        <td className="table-td max-w-[200px]">
                          <div className="flex items-center gap-2.5">
                            <CompanyLogo company={company} size="sm" />
                            <span className="truncate text-sm text-slate-700">{company.name}</span>
                          </div>
                        </td>
                        <td className="table-td">
                          <JobStatusBadge status={job.status} />
                        </td>
                        <td className="table-td whitespace-nowrap">
                          <p className="text-sm text-slate-700">{formatDate(job.postedAt)}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{postedSubline(job)}</p>
                        </td>
                        <td className="table-td">
                          {apps > 0 ? (
                            <Link
                              to={`/admin/applications?job=${job.id}`}
                              className="link text-sm"
                              aria-label={`${pluralize(apps, 'applicant')} for ${job.title}`}
                            >
                              {apps}
                            </Link>
                          ) : (
                            <span className="tabular-nums text-sm text-slate-400">0</span>
                          )}
                        </td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-1">
                            <Link to={`/admin/jobs/${job.id}/edit`} className="btn btn-ghost btn-sm">
                              Edit
                            </Link>
                            <ActionMenu items={menuItems(job)} label={`Actions for ${job.title}`} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((job) => {
                const company = companyFor(job, companies);
                const apps = appCounts.get(job.id) ?? 0;
                return (
                  <li key={job.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <CompanyLogo company={company} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1.5">
                          <Link
                            to={`/admin/jobs/${job.id}/edit`}
                            className="text-sm font-bold leading-snug text-slate-950 hover:text-brand-strong"
                          >
                            {job.title}
                          </Link>
                          {job.featured ? (
                            <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured job" />
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {company.name} · {job.category} · {job.location}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                          <JobStatusBadge status={job.status} />
                          <span className="text-xs text-slate-500">
                            {pluralize(apps, 'applicant')} · {postedSubline(job)}
                          </span>
                        </div>
                      </div>
                      <ActionMenu items={menuItems(job)} label={`Actions for ${job.title}`} triggerClassName="-mr-1.5 -mt-1" />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Link to={`/admin/jobs/${job.id}/edit`} className="btn btn-secondary btn-sm flex-1">
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit job
                      </Link>
                      {job.status === 'published' ? (
                        <Link to={`/jobs/${job.slug}`} className="btn btn-ghost btn-sm">
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </Link>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete “${deleteTarget.title}”?` : 'Delete job?'}
        description={
          <p>
            This permanently removes the job posting and removes it from anyone’s saved list. Applications already
            submitted for this role are kept in your dashboard for your records. This action cannot be undone.
          </p>
        }
        confirmLabel="Delete job"
        cancelLabel="Keep job"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
