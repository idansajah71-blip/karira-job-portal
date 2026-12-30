import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Heart, Trash2, X } from 'lucide-react';
import { useDB } from '../lib/store';
import { useDocumentTitle } from '../lib/hooks';
import { companyFor } from '../lib/jobs';
import { pluralize } from '../lib/utils';
import type { Job } from '../types';
import { CompanyLogo } from '../components/ui/Media';
import { ConfirmDialog } from '../components/ui/Modal';
import { EmptyState, JobStatusBadge } from '../components/ui/Misc';
import { JobCard } from '../components/public/JobCard';
import { useToast } from '../components/ui/Toast';

export function SavedPage() {
  useDocumentTitle('Saved jobs');
  const savedIds = useDB((s) => s.savedJobIds);
  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const toggleSaved = useDB((s) => s.toggleSaved);
  const clearSaved = useDB((s) => s.clearSaved);
  const toast = useToast();
  const [confirmClear, setConfirmClear] = useState(false);

  const savedJobs = useMemo(
    () => savedIds.map((id) => jobs.find((job) => job.id === id)).filter((job): job is Job => Boolean(job)),
    [savedIds, jobs],
  );
  const available = savedJobs.filter((job) => job.status === 'published');
  const unavailable = savedJobs.filter((job) => job.status !== 'published');
  const missingIds = savedIds.filter((id) => !jobs.some((job) => job.id === id));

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
                Saved jobs
              </li>
            </ol>
          </nav>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Saved jobs</h1>
              <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
                Your shortlist of roles worth a second look. Saved jobs stay in this browser — no account needed.
              </p>
            </div>
            {savedIds.length > 0 ? (
              <button type="button" className="btn btn-secondary btn-sm self-start sm:self-auto" onClick={() => setConfirmClear(true)}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear all
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <div className="container-page py-8 lg:py-10">
        {savedIds.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No saved jobs yet"
            description="Tap the heart on any role to keep it here for later. Your shortlist is stored only in this browser."
            action={
              <Link to="/jobs" className="btn btn-primary">
                Browse open roles
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        ) : (
          <div className="space-y-10">
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2.5 text-lg font-bold text-slate-950">
                  <span className="h-5 w-1 rounded-full bg-brand" aria-hidden="true" />
                  Open roles
                  <span className="badge badge-brand">{available.length}</span>
                </h2>
                <p className="text-sm text-slate-500">
                  {savedIds.length} saved {savedIds.length === 1 ? 'item' : 'items'} in total
                </p>
              </div>
              {available.length > 0 ? (
                <div className="grid gap-5 md:grid-cols-2">
                  {available.map((job) => (
                    <JobCard key={job.id} job={job} company={companyFor(job, companies)} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Bookmark}
                  title="No open saved roles"
                  description="None of your saved roles are accepting applications right now. Browse live roles to add new ones."
                  action={
                    <Link to="/jobs" className="btn btn-primary">
                      Browse open roles
                    </Link>
                  }
                />
              )}
            </section>

            {unavailable.length > 0 || missingIds.length > 0 ? (
              <section>
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-slate-950">No longer accepting applications</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    These saved roles were closed, unpublished, or removed by the employer.
                  </p>
                </div>
                <div className="space-y-3">
                  {unavailable.map((job) => {
                    const company = companyFor(job, companies);
                    return (
                      <div key={job.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          <CompanyLogo company={company} size="md" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-950">{job.title}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {company.name} · {job.location}
                            </p>
                            <div className="mt-1.5">
                              <JobStatusBadge status={job.status} />
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {job.status === 'archived' ? (
                            <Link to={`/jobs/${job.slug}`} className="btn btn-secondary btn-sm">
                              View posting
                            </Link>
                          ) : null}
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm text-slate-600"
                            onClick={() => {
                              toggleSaved(job.id);
                              toast.info('Removed from saved jobs', job.title);
                            }}
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {missingIds.map((id) => (
                    <div key={id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[calc(var(--app-radius-control)+4px)] bg-slate-100 text-slate-400">
                          <Bookmark className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">A saved role was removed</p>
                          <p className="mt-0.5 text-xs text-slate-500">The employer deleted this job posting.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm shrink-0 self-start text-slate-600 sm:self-auto"
                        onClick={() => {
                          toggleSaved(id);
                          toast.info('Removed from saved jobs');
                        }}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear all saved jobs?"
        description={
          <p>
            This removes all {pluralize(savedIds.length, 'saved role')} from your list. You can always save roles again
            from any job page.
          </p>
        }
        confirmLabel="Clear saved jobs"
        cancelLabel="Keep them"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearSaved();
          setConfirmClear(false);
          toast.success('Saved jobs cleared');
        }}
      />
    </>
  );
}
