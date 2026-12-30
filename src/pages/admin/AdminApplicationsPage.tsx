import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  ExternalLink,
  FileText,
  Inbox,
  Mail,
  Phone,
  Search,
  SearchX,
  Trash2,
  X,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { formatDateTime, initials, safeDate, timeAgo } from '../../lib/utils';
import { APPLICATION_STATUSES, type Application, type ApplicationStatus } from '../../types';
import { ActionMenu, type ActionMenuItem } from '../../components/ui/ActionMenu';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import {
  AdminPageHeader,
  APPLICATION_STATUS_META,
  ApplicationStatusBadge,
  EmptyState,
} from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

type StatusTab = 'all' | ApplicationStatus;

const FIELD_LABELS: Record<string, string> = {
  full_name: 'Full name',
  name: 'Full name',
  email: 'Email address',
  phone: 'Phone number',
};

function humanizeKey(key: string): string {
  const words = key.replace(/[_-]+/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : key;
}

function answerText(value: string | boolean | undefined): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'string' && value.trim()) return value.trim();
  return 'Not provided';
}

export function AdminApplicationsPage() {
  useDocumentTitle('Applications · Employer studio');
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const applications = useDB((s) => s.applications);
  const jobs = useDB((s) => s.jobs);
  const customFields = useDB((s) => s.customFields);
  const updateApplicationStatus = useDB((s) => s.updateApplicationStatus);
  const deleteApplication = useDB((s) => s.deleteApplication);

  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Application | null>(null);

  const jobFilter = searchParams.get('job') ?? '';
  const jobFilterTitle = jobFilter
    ? (jobs.find((j) => j.id === jobFilter)?.title ?? applications.find((a) => a.jobId === jobFilter)?.jobTitle ?? 'Selected job')
    : '';

  const clearJobFilter = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('job');
        return next;
      },
      { replace: true },
    );
  };

  const counts = useMemo(() => {
    const map: Record<StatusTab, number> = {
      all: applications.length,
      new: 0,
      reviewing: 0,
      shortlisted: 0,
      rejected: 0,
    };
    for (const app of applications) map[app.status] += 1;
    return map;
  }, [applications]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return applications
      .filter((app) => {
        if (jobFilter && app.jobId !== jobFilter) return false;
        if (statusTab !== 'all' && app.status !== statusTab) return false;
        if (!needle) return true;
        return [app.applicantName, app.applicantEmail, app.applicantPhone ?? '', app.jobTitle, app.companyName, ...Object.values(app.answers).map(String)]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => (safeDate(b.submittedAt)?.getTime() ?? 0) - (safeDate(a.submittedAt)?.getTime() ?? 0));
  }, [applications, jobFilter, statusTab, search]);

  const detail = detailId ? (applications.find((a) => a.id === detailId) ?? null) : null;

  const hasFilters = search.trim().length > 0 || statusTab !== 'all' || Boolean(jobFilter);
  const clearFilters = () => {
    setSearch('');
    setStatusTab('all');
    if (jobFilter) clearJobFilter();
  };

  const changeStatus = (application: Application, status: ApplicationStatus, announce = true) => {
    if (application.status === status) return;
    updateApplicationStatus(application.id, status);
    if (announce) {
      toast.success('Application status updated', `${application.applicantName} is now marked as ${APPLICATION_STATUS_META[status].label}.`);
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.applicantName;
    deleteApplication(deleteTarget.id);
    setDeleteTarget(null);
    if (detailId === deleteTarget.id) setDetailId(null);
    toast.success('Application deleted', `${name}’s application was removed from your dashboard.`);
  };

  const menuItems = (application: Application): ActionMenuItem[] => [
    { label: 'View details', icon: ExternalLink, onSelect: () => setDetailId(application.id) },
    {
      label: 'Delete application',
      icon: Trash2,
      tone: 'danger',
      separatorBefore: true,
      onSelect: () => setDeleteTarget(application),
    },
  ];

  const tabs: Array<{ value: StatusTab; label: string }> = [
    { value: 'all', label: 'All' },
    ...APPLICATION_STATUSES.map((status) => ({ value: status as StatusTab, label: APPLICATION_STATUS_META[status].label })),
  ];

  return (
    <>
      <AdminPageHeader
        title="Applications"
        description="Review everyone who applied through your job pages. Applications are simulated and stored in this browser."
        actions={
          <Link to="/admin/jobs" className="btn btn-secondary">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            View jobs
          </Link>
        }
      />

      <div className="card mb-5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <label htmlFor="admin-apps-search" className="sr-only">
              Search applications
            </label>
            <input
              id="admin-apps-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by applicant, email, role, or answer"
              className="input pl-9"
            />
          </div>
          {hasFilters ? (
            <button type="button" onClick={clearFilters} className="btn btn-ghost btn-sm shrink-0 self-start md:self-auto">
              <X className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter applications by status">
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

        {jobFilter ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-brand/25 bg-brand-softer py-1 pl-2.5 pr-1 text-xs font-medium text-brand-strong">
              <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Role: {jobFilterTitle}</span>
              <button
                type="button"
                onClick={clearJobFilter}
                className="grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors hover:bg-brand/15"
                aria-label={`Remove filter for ${jobFilterTitle}`}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          </div>
        ) : null}
      </div>

      {applications.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No applications yet"
          description="When candidates apply through your published job pages, their details land here so you can review and shortlist them."
          action={
            <>
              <Link to="/jobs" className="btn btn-primary">
                Open public job listings
              </Link>
              <Link to="/admin/jobs" className="btn btn-secondary">
                Manage jobs
              </Link>
            </>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No applications match your filters"
          description="Try a different keyword or status tab, or clear the filters to see every application."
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
            <span className="font-semibold text-slate-900">{applications.length}</span>{' '}
            {applications.length === 1 ? 'application' : 'applications'}
          </p>

          <div className="card overflow-hidden">
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th scope="col" className="table-th">Applicant</th>
                    <th scope="col" className="table-th">Role</th>
                    <th scope="col" className="table-th">Applied</th>
                    <th scope="col" className="table-th">Status</th>
                    <th scope="col" className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((application) => (
                    <tr key={application.id} className="transition-colors hover:bg-slate-50/60">
                      <td className="table-td max-w-[260px]">
                        <div className="flex items-center gap-3">
                          <span
                            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-strong"
                            aria-hidden="true"
                          >
                            {initials(application.applicantName)}
                          </span>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setDetailId(application.id)}
                              className="block max-w-full truncate text-left font-semibold text-slate-950 transition-colors hover:text-brand-strong"
                            >
                              {application.applicantName}
                            </button>
                            <p className="mt-0.5 truncate text-xs text-slate-500">{application.applicantEmail}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td max-w-[240px]">
                        <p className="truncate font-medium text-slate-800">{application.jobTitle}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{application.companyName || 'Unknown company'}</p>
                      </td>
                      <td className="table-td whitespace-nowrap">
                        <p className="text-sm text-slate-700">{timeAgo(application.submittedAt)}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{formatDateTime(application.submittedAt)}</p>
                      </td>
                      <td className="table-td">
                        <label htmlFor={`status-${application.id}`} className="sr-only">
                          Status for {application.applicantName}
                        </label>
                        <select
                          id={`status-${application.id}`}
                          value={application.status}
                          onChange={(event) => changeStatus(application, event.target.value as ApplicationStatus)}
                          className="select select-sm w-[148px]"
                        >
                          {APPLICATION_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {APPLICATION_STATUS_META[status].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="table-td">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDetailId(application.id)}>
                            View
                          </button>
                          <ActionMenu items={menuItems(application)} label={`Actions for ${application.applicantName}`} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((application) => (
                <li key={application.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-strong"
                      aria-hidden="true"
                    >
                      {initials(application.applicantName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setDetailId(application.id)}
                        className="block max-w-full truncate text-left text-sm font-bold text-slate-950 hover:text-brand-strong"
                      >
                        {application.applicantName}
                      </button>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{application.applicantEmail}</p>
                      <p className="mt-1.5 text-xs text-slate-600">
                        <span className="font-medium text-slate-800">{application.jobTitle}</span>
                        {application.companyName ? ` · ${application.companyName}` : ''}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <ApplicationStatusBadge status={application.status} />
                        <span className="text-xs text-slate-500">{timeAgo(application.submittedAt)}</span>
                      </div>
                    </div>
                    <ActionMenu items={menuItems(application)} label={`Actions for ${application.applicantName}`} triggerClassName="-mr-1.5 -mt-1" />
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <label htmlFor={`status-m-${application.id}`} className="sr-only">
                      Status for {application.applicantName}
                    </label>
                    <select
                      id={`status-m-${application.id}`}
                      value={application.status}
                      onChange={(event) => changeStatus(application, event.target.value as ApplicationStatus)}
                      className="select select-sm min-w-0 flex-1"
                    >
                      {APPLICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {APPLICATION_STATUS_META[status].label}
                        </option>
                      ))}
                    </select>
                    <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={() => setDetailId(application.id)}>
                      View details
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {detail ? (
        <ApplicationDetailModal
          application={detail}
          fieldLabels={Object.fromEntries(customFields.map((f) => [f.key, f.label]))}
          onClose={() => setDetailId(null)}
          onStatusChange={(status) => changeStatus(detail, status)}
          onDelete={() => {
            setDetailId(null);
            setDeleteTarget(detail);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete ${deleteTarget.applicantName}’s application?` : 'Delete application?'}
        description={
          <p>
            This permanently removes the application and all of its answers from your dashboard. The candidate is not notified.
            This action cannot be undone.
          </p>
        }
        confirmLabel="Delete application"
        cancelLabel="Keep application"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Detail modal                                                              */
/* -------------------------------------------------------------------------- */

function ApplicationDetailModal({
  application,
  fieldLabels,
  onClose,
  onStatusChange,
  onDelete,
}: {
  application: Application;
  fieldLabels: Record<string, string>;
  onClose: () => void;
  onStatusChange: (status: ApplicationStatus) => void;
  onDelete: () => void;
}) {
  const answerEntries = Object.entries(application.answers);
  const labelFor = (key: string) => fieldLabels[key] ?? FIELD_LABELS[key] ?? humanizeKey(key);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={
        <span className="flex flex-wrap items-center gap-2.5">
          {application.applicantName}
          <ApplicationStatusBadge status={application.status} />
        </span>
      }
      description={`Applied for ${application.jobTitle}${application.companyName ? ` at ${application.companyName}` : ''}`}
      footer={
        <>
          <button type="button" className="btn btn-danger-soft btn-sm mr-auto" onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>
          <button type="button" className="btn btn-primary sm:min-w-[96px]" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Email</p>
            <a href={`mailto:${application.applicantEmail}`} className="mt-1 flex items-start gap-2 break-all text-sm font-medium text-slate-900 hover:text-brand-strong">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              {application.applicantEmail}
            </a>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Phone</p>
            {application.applicantPhone ? (
              <a href={`tel:${application.applicantPhone.replace(/[^\d+]/g, '')}`} className="mt-1 flex items-start gap-2 text-sm font-medium text-slate-900 hover:text-brand-strong">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                {application.applicantPhone}
              </a>
            ) : (
              <p className="mt-1 flex items-start gap-2 text-sm text-slate-500">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                Not provided
              </p>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Submitted</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{formatDateTime(application.submittedAt)}</p>
            <p className="mt-0.5 text-xs text-slate-500">{timeAgo(application.submittedAt)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Resume</p>
            <p className="mt-1 flex items-start gap-2 break-all text-sm font-medium text-slate-900">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              {application.resumeName || 'Not attached'}
            </p>
            {application.resumeName ? (
              <p className="mt-1 pl-6 text-xs text-slate-500">File name recorded only — this demo doesn’t store uploaded files.</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <p className="text-sm font-semibold text-slate-900">Pipeline status</p>
            <p className="mt-0.5 text-xs text-slate-500">Move this candidate through your hiring stages.</p>
          </div>
          <div>
            <label htmlFor={`detail-status-${application.id}`} className="sr-only">
              Application status for {application.applicantName}
            </label>
            <select
              id={`detail-status-${application.id}`}
              value={application.status}
              onChange={(event) => onStatusChange(event.target.value as ApplicationStatus)}
              className="select select-sm w-full sm:w-44"
            >
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {APPLICATION_STATUS_META[status].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-950">Application answers</h3>
          {answerEntries.length > 0 ? (
            <dl className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {answerEntries.map(([key, value]) => (
                <div key={key} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] sm:gap-4">
                  <dt className="text-xs font-semibold text-slate-500 sm:pt-0.5">{labelFor(key)}</dt>
                  <dd className="whitespace-pre-line break-words text-sm text-slate-800">{answerText(value)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-sm text-slate-500">
              No custom answers were recorded for this application — only the applicant’s name and contact details.
            </p>
          )}
          <p className="mt-3 text-xs text-slate-400">
            Answer labels reflect your current application form. If a field was renamed or removed, its saved key is shown
            instead.
          </p>
        </div>
      </div>
    </Modal>
  );
}
