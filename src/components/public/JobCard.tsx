import { Link } from 'react-router-dom';
import { ArrowUpRight, Briefcase, Clock, Heart, MapPin, MonitorSmartphone } from 'lucide-react';
import type { Company, Job } from '../../types';
import { useDB } from '../../lib/store';
import { useToast } from '../ui/Toast';
import { CompanyLogo } from '../ui/Media';
import { cn, closingInfo, formatSalaryCompact, timeAgo } from '../../lib/utils';

/* -------------------------------------------------------------------------- */
/*  Save button                                                               */
/* -------------------------------------------------------------------------- */

export function SaveJobButton({
  jobId,
  jobTitle,
  withLabel = false,
  className,
}: {
  jobId: string;
  jobTitle: string;
  withLabel?: boolean;
  className?: string;
}) {
  const saved = useDB((s) => s.savedJobIds.includes(jobId));
  const toggleSaved = useDB((s) => s.toggleSaved);
  const { toast } = useToast();

  const onClick = () => {
    const nowSaved = toggleSaved(jobId);
    toast({
      title: nowSaved ? 'Saved to your list' : 'Removed from saved jobs',
      description: jobTitle,
      tone: nowSaved ? 'success' : 'info',
    });
  };

  if (withLabel) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        className={cn('btn btn-secondary', saved && 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100', className)}
      >
        <Heart className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden="true" />
        {saved ? 'Saved' : 'Save job'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${jobTitle} from saved jobs` : `Save ${jobTitle}`}
      title={saved ? 'Remove from saved jobs' : 'Save job'}
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-colors',
        saved
          ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-900',
        className,
      )}
    >
      <Heart className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden="true" />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Job card                                                                  */
/* -------------------------------------------------------------------------- */

function CompanyIdentity({ company, size = 'md' }: { company: Company; size?: 'sm' | 'md' }) {
  if (!company.slug) {
    return (
      <span className="flex min-w-0 items-center gap-3">
        <CompanyLogo company={company} size={size} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-slate-800">{company.name}</span>
          <span className="mt-0.5 block text-xs text-slate-500">Company profile unavailable</span>
        </span>
      </span>
    );
  }
  return (
    <Link
      to={`/companies/${company.slug}`}
      className="flex min-w-0 items-center gap-3 rounded-xl transition-opacity hover:opacity-85"
    >
      <CompanyLogo company={company} size={size} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-slate-800">{company.name}</span>
        <span className="mt-0.5 block text-xs text-slate-500">{company.industry || 'Company'}</span>
      </span>
    </Link>
  );
}

export function JobCard({ job, company }: { job: Job; company: Company }) {
  const salary = formatSalaryCompact(job);
  const closing = closingInfo(job.closingAt);
  const detailPath = `/jobs/${job.slug}`;

  return (
    <article className="card card-hover group flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <CompanyIdentity company={company} />
        <SaveJobButton jobId={job.id} jobTitle={job.title} className="-mr-1 -mt-1" />
      </div>

      <div className="mt-4 flex-1">
        <h3 className="text-[1.075rem] font-bold leading-snug text-slate-950">
          <Link to={detailPath} className="transition-colors group-hover:text-brand-strong">
            {job.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">{job.summary}</p>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <span className="chip">
            <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {job.location}
          </span>
          <span className="chip">
            <Briefcase className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {job.type}
          </span>
          <span className="chip">
            <MonitorSmartphone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {job.workMode}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">{salary ?? 'Competitive salary'}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
            <span>{timeAgo(job.postedAt)}</span>
            {closing && closing.tone !== 'normal' ? (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 font-semibold',
                    closing.tone === 'closed' ? 'text-slate-500' : 'text-amber-700',
                  )}
                >
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {closing.tone === 'closed' ? 'Closing date passed' : closing.label}
                </span>
              </>
            ) : null}
          </p>
        </div>
        <Link
          to={detailPath}
          className="btn btn-secondary btn-sm shrink-0"
          aria-label={`View role: ${job.title}`}
        >
          View role
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Compact job row (used in similar jobs fallback / saved unavailable)       */
/* -------------------------------------------------------------------------- */

export function JobRow({ job, company }: { job: Job; company: Company }) {
  const salary = formatSalaryCompact(job);
  return (
    <div className="card flex items-center gap-4 p-4">
      <CompanyLogo company={company} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-950">{job.title}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {company.name} · {job.location} · {job.type}
        </p>
        <p className="mt-0.5 text-xs font-medium text-slate-600">{salary ?? 'Competitive salary'}</p>
      </div>
      <Link to={`/jobs/${job.slug}`} className="btn btn-secondary btn-sm shrink-0">
        View
      </Link>
    </div>
  );
}
