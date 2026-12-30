import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { ApplicationStatus, JobStatus } from '../../types';

/* -------------------------------------------------------------------------- */
/*  Empty state                                                               */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--app-radius-card)] border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center sm:py-14',
        className,
      )}
    >
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-[0_8px_20px_-12px_rgba(15,23,42,0.25)]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
      {description ? <div className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">{description}</div> : null}
      {action ? <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">{action}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section heading (public pages)                                            */
/* -------------------------------------------------------------------------- */

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-[2rem] sm:leading-[1.15]">{title}</h2>
        {description ? <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Status badges                                                             */
/* -------------------------------------------------------------------------- */

export const JOB_STATUS_META: Record<JobStatus, { label: string; badge: string; dot: string }> = {
  published: { label: 'Published', badge: 'badge-success', dot: 'bg-emerald-500' },
  draft: { label: 'Draft', badge: 'badge-neutral', dot: 'bg-slate-400' },
  archived: { label: 'Archived', badge: 'badge-warning', dot: 'bg-amber-500' },
};

export function JobStatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const meta = JOB_STATUS_META[status] ?? JOB_STATUS_META.draft;
  return (
    <span className={cn('badge', meta.badge, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export const APPLICATION_STATUS_META: Record<ApplicationStatus, { label: string; badge: string; bar: string; dot: string }> = {
  new: { label: 'New', badge: 'badge-info', bar: 'bg-sky-500', dot: 'bg-sky-500' },
  reviewing: { label: 'Reviewing', badge: 'badge-warning', bar: 'bg-amber-500', dot: 'bg-amber-500' },
  shortlisted: { label: 'Shortlisted', badge: 'badge-success', bar: 'bg-emerald-500', dot: 'bg-emerald-500' },
  rejected: { label: 'Rejected', badge: 'badge-danger', bar: 'bg-rose-500', dot: 'bg-rose-500' },
};

export function ApplicationStatusBadge({ status, className }: { status: ApplicationStatus; className?: string }) {
  const meta = APPLICATION_STATUS_META[status] ?? APPLICATION_STATUS_META.new;
  return (
    <span className={cn('badge', meta.badge, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function ArticleStatusBadge({ status, className }: { status: 'published' | 'draft'; className?: string }) {
  return (
    <span className={cn('badge', status === 'published' ? 'badge-success' : 'badge-neutral', className)}>
      <span
        className={cn('h-1.5 w-1.5 rounded-full', status === 'published' ? 'bg-emerald-500' : 'bg-slate-400')}
        aria-hidden="true"
      />
      {status === 'published' ? 'Published' : 'Draft'}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Pagination                                                                */
/* -------------------------------------------------------------------------- */

function buildPageList(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((p) => pages.add(p));
  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const out: Array<number | 'ellipsis'> = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous && page - previous > 1) out.push('ellipsis');
    out.push(page);
    previous = page;
  }
  return out;
}

export function Pagination({
  page,
  totalPages,
  onChange,
  className,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  const items = buildPageList(page, totalPages);
  return (
    <nav aria-label="Pagination" className={cn('flex flex-wrap items-center justify-center gap-1.5', className)}>
      <button
        type="button"
        className="btn btn-secondary btn-icon btn-sm"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      {items.map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-slate-400" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={cn('btn btn-icon btn-sm min-w-9 tabular-nums', item === page ? 'btn-primary' : 'btn-secondary')}
            onClick={() => onChange(item)}
            aria-label={`Page ${item}`}
            aria-current={item === page ? 'page' : undefined}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        className="btn btn-secondary btn-icon btn-sm"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page header (admin pages)                                                 */
/* -------------------------------------------------------------------------- */

export function AdminPageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {breadcrumb ? <div className="mb-2 text-sm text-slate-500">{breadcrumb}</div> : null}
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[1.75rem]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </div>
  );
}
