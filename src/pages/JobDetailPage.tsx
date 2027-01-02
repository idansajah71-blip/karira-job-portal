import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Check,
  Clock,
  ExternalLink,
  Gift,
  Mail,
  MapPin,
  MonitorSmartphone,
  SearchX,
  Share2,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useDB } from '../lib/store';
import { copyToClipboard, useDocumentTitle } from '../lib/hooks';
import { companyFor, publishedJobs, similarJobs, sortByNewest } from '../lib/jobs';
import {
  closingInfo,
  cn,
  formatDate,
  formatSalaryFull,
  isValidEmail,
  pluralize,
  timeAgo,
  toExternalUrl,
} from '../lib/utils';
import { CompanyLogo } from '../components/ui/Media';
import { EmptyState, SectionHeading } from '../components/ui/Misc';
import { ApplicationWizard } from '../components/public/ApplicationWizard';
import { JobCard, SaveJobButton } from '../components/public/JobCard';
import { useToast } from '../components/ui/Toast';

/* -------------------------------------------------------------------------- */
/*  Unavailable role (missing or draft)                                       */
/* -------------------------------------------------------------------------- */

function RoleUnavailable({ draft }: { draft: boolean }) {
  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const suggestions = sortByNewest(publishedJobs(jobs)).slice(0, 3);

  return (
    <div className="container-page py-12 sm:py-16">
      <EmptyState
        icon={SearchX}
        title={draft ? 'This role isn’t published yet' : 'This role is no longer available'}
        description={
          draft
            ? 'The employer is still preparing this posting. Browse live roles to find something else that fits.'
            : 'It may have been removed, or the link may be incorrect. Explore current openings instead.'
        }
        action={
          <>
            <Link to="/jobs" className="btn btn-primary">
              Browse open roles
            </Link>
            <Link to="/" className="btn btn-secondary">
              Back to home
            </Link>
          </>
        }
      />
      {suggestions.length > 0 ? (
        <div className="mt-12">
          <SectionHeading eyebrow="Keep exploring" title="Other open roles" />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((item) => (
              <JobCard key={item.id} job={item} company={companyFor(item, companies)} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="flex items-center gap-2.5 text-lg font-bold text-slate-950">
        <span className="h-5 w-1 rounded-full bg-brand" aria-hidden="true" />
        {title}
      </h2>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Job detail page                                                           */
/* -------------------------------------------------------------------------- */

export function JobDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const job = useDB((s) => s.jobs.find((j) => j.slug === slug));
  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [bannerFailed, setBannerFailed] = useState('');
  const toast = useToast();

  useDocumentTitle(job && job.status === 'published' ? job.title : 'Role unavailable');

  if (!job || job.status === 'draft') {
    return <RoleUnavailable draft={job?.status === 'draft'} />;
  }

  const isOpen = job.status === 'published';
  const company = companyFor(job, companies);
  const similar = similarJobs(job, jobs, companies, 3);
  const closing = closingInfo(job.closingAt);
  const hasSalary = (job.salaryMin ?? 0) > 0 || (job.salaryMax ?? 0) > 0;
  const applyUrl = toExternalUrl(job.applyUrl);
  const applyEmail = job.applyEmail && isValidEmail(job.applyEmail) ? job.applyEmail : '';
  const descriptionParagraphs = job.description
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  const onShare = async () => {
    const url = window.location.href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: job.title, text: `${job.title} at ${company.name}`, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    const ok = await copyToClipboard(url);
    if (ok) toast.success('Link copied', 'Share this role with anyone.');
    else toast.error('Could not copy link', 'Copy the address from your browser bar instead.');
  };

  return (
    <div className={isOpen ? 'pb-24 lg:pb-0' : undefined}>
      <div className="border-b border-slate-200/80 bg-slate-50/70">
        <div className="container-page py-4">
          <nav aria-label="Breadcrumb" className="min-w-0 text-sm text-slate-500">
            <ol className="flex min-w-0 items-center gap-1.5">
              <li className="shrink-0">
                <Link to="/" className="transition-colors hover:text-slate-900">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="shrink-0">
                <Link to="/jobs" className="transition-colors hover:text-slate-900">
                  Jobs
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="min-w-0 truncate font-medium text-slate-800" aria-current="page">
                {job.title}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <div className="container-page py-8 lg:py-10">
        {!isOpen ? (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:p-5">
            <Archive className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">This role is closed</p>
              <p className="mt-0.5 leading-relaxed text-amber-800">
                Applications are no longer being accepted. Explore similar open roles below, or browse all current
                openings.
              </p>
            </div>
          </div>
        ) : null}

        {/* Job banner (optional photo) */}
        {job.bannerUrl?.trim() && bannerFailed !== job.bannerUrl.trim() ? (
          <div className="card mb-6 overflow-hidden p-0">
            <img
              src={job.bannerUrl.trim()}
              alt=""
              className="h-44 w-full object-cover sm:h-56"
              onError={() => setBannerFailed(job.bannerUrl?.trim() ?? '')}
            />
          </div>
        ) : null}

        {/* Header card */}
        <div className="card p-5 sm:p-7 lg:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <CompanyLogo company={company} size="xl" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {job.featured && isOpen ? (
                  <span className="badge badge-warning">
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                    Featured
                  </span>
                ) : null}
                <span className="badge badge-brand">{job.category}</span>
                {!isOpen ? <span className="badge badge-neutral">Applications closed</span> : null}
              </div>
              <h1 className="mt-2.5 text-balance text-2xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-3xl lg:text-[2.1rem]">
                {job.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                {company.slug ? (
                  <Link
                    to={`/companies/${company.slug}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-800 transition-colors hover:text-brand-strong"
                  >
                    <Building2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {company.name}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                    <Building2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {company.name}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {job.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  Posted {timeAgo(job.postedAt)}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-start">
              <SaveJobButton jobId={job.id} jobTitle={job.title} withLabel />
              <button
                type="button"
                onClick={onShare}
                className="btn btn-secondary btn-icon"
                aria-label="Share this job"
                title="Share this job"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {job.summary ? (
            <p className="mt-5 max-w-3xl text-pretty text-[15px] leading-relaxed text-slate-600">{job.summary}</p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-5">
            <span className="chip">
              <Briefcase className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {job.type}
            </span>
            <span className="chip">
              <MonitorSmartphone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {job.workMode}
            </span>
            <span className="chip">
              <TrendingUp className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {job.experience}
            </span>
            {closing ? (
              <span
                className={cn(
                  'chip',
                  closing.tone === 'soon' && isOpen && 'border-amber-200 bg-amber-50 text-amber-800',
                  closing.tone === 'closed' && 'border-slate-200 bg-slate-100 text-slate-600',
                )}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {closing.tone === 'closed' && isOpen ? 'Closing date passed' : closing.label}
              </span>
            ) : null}
          </div>
        </div>

        {isOpen && closing?.tone === 'closed' ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
            The stated closing date has passed. The employer may still be reviewing applications — you can still apply,
            but response times may vary.
          </div>
        ) : null}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
          {/* Main content */}
          <div className="card min-w-0 space-y-8 p-5 sm:p-7 lg:p-8">
            <DetailSection title="About the role">
              <div className="space-y-3.5">
                {descriptionParagraphs.length > 0 ? (
                  descriptionParagraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line text-[15px] leading-[1.8] text-slate-700">
                      {paragraph}
                    </p>
                  ))
                ) : (
                  <p className="text-sm italic text-slate-500">No description was provided for this role.</p>
                )}
              </div>
            </DetailSection>

            {job.responsibilities.length > 0 ? (
              <DetailSection title="What you’ll do">
                <ul className="space-y-3">
                  {job.responsibilities.map((item, index) => (
                    <li key={index} className="flex items-start gap-3 text-[15px] leading-relaxed text-slate-700">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-strong">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </DetailSection>
            ) : null}

            {job.requirements.length > 0 ? (
              <DetailSection title="What we’re looking for">
                <ul className="space-y-3">
                  {job.requirements.map((item, index) => (
                    <li key={index} className="flex items-start gap-3 text-[15px] leading-relaxed text-slate-700">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">
                        {index + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </DetailSection>
            ) : null}

            {job.benefits.length > 0 ? (
              <DetailSection title="Benefits & perks">
                <div className="grid gap-3 sm:grid-cols-2">
                  {job.benefits.map((benefit, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm leading-relaxed text-slate-700"
                    >
                      <Gift className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>
              </DetailSection>
            ) : null}

            {job.skills.length > 0 ? (
              <DetailSection title="Skills & keywords">
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </DetailSection>
            ) : null}
          </div>

          {/* Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            <div className="card p-5 sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Salary</p>
              <p className="mt-1.5 font-display text-xl font-extrabold tracking-tight text-slate-950">
                {formatSalaryFull(job)}
              </p>
              {!hasSalary ? (
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  The employer hasn’t shared a range for this role.
                </p>
              ) : null}

              <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
                {[
                  { icon: Briefcase, label: 'Job type', value: job.type },
                  { icon: MonitorSmartphone, label: 'Work mode', value: job.workMode },
                  { icon: TrendingUp, label: 'Experience', value: job.experience },
                  { icon: MapPin, label: 'Location', value: job.location },
                  { icon: Clock, label: 'Posted', value: formatDate(job.postedAt) },
                  {
                    icon: Clock,
                    label: 'Closing date',
                    value: closing ? (closing.tone === 'closed' ? `Passed (${formatDate(job.closingAt)})` : formatDate(job.closingAt)) : 'Open until filled',
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.label} className="flex items-start justify-between gap-4">
                      <dt className="inline-flex items-center gap-2 text-slate-500">
                        <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        {row.label}
                      </dt>
                      <dd className="text-right font-semibold text-slate-900">{row.value}</dd>
                    </div>
                  );
                })}
              </dl>

              <div className="mt-5 border-t border-slate-100 pt-5">
                {isOpen ? (
                  <>
                    <button type="button" className="btn btn-primary btn-lg w-full" onClick={() => setWizardOpen(true)}>
                      Apply now
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">
                      Simulated application — takes about 2 minutes and stays in this browser.
                    </p>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-secondary btn-lg w-full" disabled>
                      Applications closed
                    </button>
                    <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">
                      This posting is archived. Browse open roles to find current openings.
                    </p>
                  </>
                )}
              </div>

              {isOpen && (applyUrl || applyEmail) ? (
                <div className="mt-5 border-t border-slate-100 pt-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Also apply via</p>
                  <div className="mt-2.5 flex flex-col gap-2 text-sm">
                    {applyUrl ? (
                      <a
                        href={applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link inline-flex items-start gap-1.5 break-all"
                      >
                        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Employer website</span>
                      </a>
                    ) : null}
                    {applyEmail ? (
                      <a href={`mailto:${applyEmail}`} className="link inline-flex items-start gap-1.5 break-all">
                        <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{applyEmail}</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="card p-5">
              <div className="flex items-center gap-3">
                <CompanyLogo company={company} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-950">{company.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {company.industry}
                    {company.location ? ` · ${company.location}` : ''}
                  </p>
                </div>
              </div>
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">{company.about}</p>
              {company.slug ? (
                <Link to={`/companies/${company.slug}`} className="btn btn-secondary btn-sm mt-4 w-full">
                  View company profile
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <p className="mt-3 text-xs italic text-slate-500">This company profile is not available.</p>
              )}
            </div>
          </aside>
        </div>

        {/* Similar jobs */}
        {similar.length > 0 ? (
          <section className="mt-14">
            <SectionHeading
              eyebrow="You might also like"
              title={isOpen ? 'Similar open roles' : 'Explore similar open roles'}
              action={
                <Link to="/jobs" className="btn btn-secondary">
                  View all jobs
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {similar.map((item) => (
                <JobCard key={item.id} job={item} company={companyFor(item, companies)} />
              ))}
            </div>
          </section>
        ) : isOpen ? (
          <p className="mt-12 text-center text-sm text-slate-500">
            {pluralize(1, 'open role')} on the site right now — <Link to="/jobs" className="link">browse all jobs</Link>.
          </p>
        ) : null}
      </div>

      {/* Mobile sticky apply bar */}
      {isOpen ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_-18px_rgba(15,23,42,0.35)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-2.5">
            <button type="button" className="btn btn-primary btn-lg flex-1" onClick={() => setWizardOpen(true)}>
              Apply now
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <SaveJobButton jobId={job.id} jobTitle={job.title} withLabel className="btn-lg" />
          </div>
        </div>
      ) : null}

      {isOpen ? (
        <ApplicationWizard
          job={job}
          companyName={company.name}
          open={wizardOpen}
          onClose={() => setWizardOpen(false)}
        />
      ) : null}
    </div>
  );
}
