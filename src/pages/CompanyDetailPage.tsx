import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Users,
} from 'lucide-react';
import { useDB } from '../lib/store';
import { useDocumentTitle } from '../lib/hooks';
import { publishedJobs, sortByNewest } from '../lib/jobs';
import { cn, contrastText, darken, formatDate, isValidEmail, mixHex, pluralize, toExternalUrl } from '../lib/utils';
import { CompanyLogo, useImageLoaded } from '../components/ui/Media';
import { EmptyState, SectionHeading } from '../components/ui/Misc';
import { JobCard } from '../components/public/JobCard';

export function CompanyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const company = useDB((s) => s.companies.find((c) => c.slug === slug));
  const jobs = useDB((s) => s.jobs);
  useDocumentTitle(company ? company.name : 'Company not found');

  const coverUrl = company?.coverUrl?.trim() ?? '';
  const cover = useImageLoaded(coverUrl);
  const [coverFailed, setCoverFailed] = useState(false);
  useEffect(() => {
    setCoverFailed(false);
  }, [coverUrl]);
  const showCover = Boolean(coverUrl) && !coverFailed;

  if (!company) {
    return (
      <div className="container-page py-12 sm:py-16">
        <EmptyState
          icon={Building2}
          title="Company not found"
          description="This company profile may have been removed or the link may be incorrect. Explore other hiring teams instead."
          action={
            <>
              <Link to="/companies" className="btn btn-primary">
                Browse companies
              </Link>
              <Link to="/jobs" className="btn btn-secondary">
                Browse open roles
              </Link>
            </>
          }
        />
      </div>
    );
  }

  const openJobs = sortByNewest(publishedJobs(jobs).filter((job) => job.companyId === company.id));
  const totalRoles = jobs.filter((job) => job.companyId === company.id).length;
  const website = toExternalUrl(company.website);
  const email = company.email && isValidEmail(company.email) ? company.email : '';
  const brandColor = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(company.brandColor) ? company.brandColor : '#475569';
  const onBrand = contrastText(brandColor);

  const snapshot = [
    { icon: Building2, label: 'Industry', value: company.industry || 'Not specified' },
    { icon: Users, label: 'Company size', value: company.size ? `${company.size} employees` : 'Not specified' },
    { icon: CalendarDays, label: 'Founded', value: company.founded ? String(company.founded) : 'Not specified' },
    { icon: MapPin, label: 'Location', value: company.location || 'Indonesia' },
    { icon: Briefcase, label: 'Open roles', value: pluralize(openJobs.length, 'open role') },
  ];

  return (
    <div className="pb-16 sm:pb-20">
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
                <Link to="/companies" className="transition-colors hover:text-slate-900">
                  Companies
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="min-w-0 truncate font-medium text-slate-800" aria-current="page">
                {company.name}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <div className="container-page pt-6 sm:pt-8">
        {/* Company header */}
        <div className="card overflow-hidden">
          <div
            className="relative h-28 sm:h-36"
            style={{
              background: `linear-gradient(120deg, ${brandColor} 0%, ${darken(brandColor, 0.35)} 100%)`,
            }}
          >
            {showCover ? (
              <>
                {!cover.loaded ? <span className="img-shimmer absolute inset-0" aria-hidden="true" /> : null}
                <img
                  ref={cover.ref}
                  src={coverUrl}
                  alt=""
                  className={cn(
                    'absolute inset-0 h-full w-full object-cover transition-opacity duration-300',
                    cover.loaded ? 'opacity-100' : 'opacity-0',
                  )}
                  onLoad={cover.onLoad}
                  onError={() => setCoverFailed(true)}
                />
              </>
            ) : (
              <>
                <svg className="absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
                  <defs>
                    <pattern id="company-banner-dots" width="26" height="26" patternUnits="userSpaceOnUse">
                      <circle cx="2" cy="2" r="1.3" fill="#ffffff" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#company-banner-dots)" />
                </svg>
                <span
                  className="absolute -right-10 -top-16 h-56 w-56 rounded-full opacity-30 blur-2xl"
                  style={{ background: mixHex(brandColor, '#ffffff', 0.5) }}
                  aria-hidden="true"
                />
              </>
            )}
            <span
              className="absolute right-8 top-5 z-10 hidden items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] sm:inline-flex"
              style={{
                background: showCover ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.16)',
                color: '#ffffff',
                backdropFilter: showCover ? 'blur(6px)' : undefined,
              }}
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              {company.industry || 'Company'}
            </span>
          </div>

          <div className="px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
              <CompanyLogo company={company} size="xl" className="ring-4 ring-white sm:h-24 sm:w-24" />
              <div className="flex flex-wrap gap-2.5">
                {website ? (
                  <a href={website} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                    <Globe className="h-4 w-4" aria-hidden="true" />
                    Website
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
                {email ? (
                  <a href={`mailto:${email}`} className="btn btn-secondary btn-sm">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Email
                  </a>
                ) : null}
                {openJobs.length > 0 ? (
                  <a href="#open-roles" className="btn btn-primary btn-sm">
                    View {pluralize(openJobs.length, 'open role')}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{company.name}</h1>
                {company.featured ? <span className="badge badge-warning">Featured employer</span> : null}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {company.location || 'Indonesia'}
                </span>
                {company.size ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {company.size} employees
                  </span>
                ) : null}
                {company.founded ? (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    Founded {company.founded}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {company.website ? company.website.replace(/^https?:\/\//i, '').replace(/\/$/, '') : 'Website not listed'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
          <div className="min-w-0 space-y-6">
            <section className="card p-5 sm:p-7 lg:p-8">
              <h2 className="flex items-center gap-2.5 text-lg font-bold text-slate-950">
                <span className="h-5 w-1 rounded-full bg-brand" aria-hidden="true" />
                About {company.name}
              </h2>
              <p className="mt-3.5 whitespace-pre-line text-[15px] leading-[1.85] text-slate-700">
                {company.about || 'This company has not added a description yet.'}
              </p>
            </section>

            {company.culture.length > 0 ? (
              <section className="card p-5 sm:p-7 lg:p-8">
                <h2 className="flex items-center gap-2.5 text-lg font-bold text-slate-950">
                  <span className="h-5 w-1 rounded-full bg-brand" aria-hidden="true" />
                  Life & culture
                </h2>
                <p className="mt-2 text-sm text-slate-500">What it feels like to work here, in the team’s own words.</p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {company.culture.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center rounded-full border border-brand/15 bg-brand-softer px-3.5 py-2 text-sm font-medium text-brand-strong"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            {company.benefits.length > 0 ? (
              <section className="card p-5 sm:p-7 lg:p-8">
                <h2 className="flex items-center gap-2.5 text-lg font-bold text-slate-950">
                  <span className="h-5 w-1 rounded-full bg-brand" aria-hidden="true" />
                  Benefits & perks
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {company.benefits.map((benefit) => (
                    <div
                      key={benefit}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm leading-relaxed text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <aside className="card p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="text-sm font-bold text-slate-950">Company snapshot</h2>
            <dl className="mt-4 space-y-3.5 text-sm">
              {snapshot.map((row) => {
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
              {website ? (
                <div className="flex items-start justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 text-slate-500">
                    <Globe className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    Website
                  </dt>
                  <dd className="min-w-0 text-right">
                    <a
                      href={website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link inline-flex items-center gap-1 break-all"
                    >
                      {website.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </dd>
                </div>
              ) : null}
              {email ? (
                <div className="flex items-start justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 text-slate-500">
                    <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    Email
                  </dt>
                  <dd className="min-w-0 break-all text-right">
                    <a href={`mailto:${email}`} className="link">
                      {email}
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
              Profile last updated {formatDate(company.updatedAt)}. {totalRoles > 0 ? `${pluralize(totalRoles, 'role')} listed in total.` : ''}
            </p>
            <div
              className="mt-4 hidden h-1.5 w-full rounded-full lg:block"
              style={{ background: `linear-gradient(90deg, ${brandColor}, ${mixHex(brandColor, '#ffffff', 0.35)})`, color: onBrand }}
              aria-hidden="true"
            />
          </aside>
        </div>

        {/* Open roles */}
        <section id="open-roles" className="mt-14 scroll-mt-24">
          <SectionHeading
            eyebrow="Now hiring"
            title={`Open roles at ${company.name}`}
            description={
              openJobs.length > 0
                ? `Showing ${pluralize(openJobs.length, 'live role')}. New openings appear here automatically once published.`
                : 'There are no live roles at this company right now.'
            }
            action={
              <Link to="/jobs" className="btn btn-secondary">
                Browse all jobs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          {openJobs.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {openJobs.map((job) => (
                <JobCard key={job.id} job={job} company={company} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Briefcase}
              title="No open roles right now"
              description="This team isn’t actively hiring at the moment. Check back later, or explore other companies hiring today."
              action={
                <>
                  <Link to="/companies" className="btn btn-primary">
                    Browse companies
                  </Link>
                  <Link to="/jobs" className="btn btn-secondary">
                    Browse all jobs
                  </Link>
                </>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}
