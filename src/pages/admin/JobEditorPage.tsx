import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Building2,
  CalendarDays,
  ExternalLink,
  FilePenLine,
  RotateCcw,
  Save,
  SearchX,
  Send,
  Trash2,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { allCategories } from '../../lib/jobs';
import {
  emptyJobFormValues,
  jobToFormValues,
} from '../../lib/forms';
import {
  hasErrors,
  slugFromTitle,
  validateJobForm,
  type JobFormValues,
} from '../../lib/validation';
import {
  CURRENCIES,
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  SALARY_PERIODS,
  WORK_MODES,
  type Company,
  type Job,
  type JobStatus,
} from '../../types';
import {
  dateInputToISO,
  dateInputValue,
  daysFromNowISO,
  formatSalaryCompact,
  formatSalaryFull,
  closingInfo,
  cn,
  uniqueSlug,
} from '../../lib/utils';
import {
  describedBy,
  ErrorSummary,
  Field,
  ListEditor,
  SegmentedControl,
  Switch,
  TagInput,
  type SegmentedOption,
} from '../../components/ui/Form';
import { ConfirmDialog } from '../../components/ui/Modal';
import { ImagePicker } from '../../components/ui/ImageField';
import { AdminPageHeader, EmptyState, JobStatusBadge } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

function initialJobValues(
  existing: Job | undefined,
  companies: Company[],
  preferredCompanyId: string | null,
): JobFormValues {
  if (existing) return jobToFormValues(existing);
  const preferred = preferredCompanyId && companies.some((c) => c.id === preferredCompanyId) ? preferredCompanyId : '';
  return emptyJobFormValues(preferred || companies[0]?.id || '');
}

export function JobEditorPage() {
  const { id } = useParams<{ id: string }>();
  // Remounting per id keeps form state, dirty tracking and slug behaviour in sync when navigating.
  return <JobEditor key={id ?? 'new'} jobId={id ?? null} />;
}

function JobEditor({ jobId }: { jobId: string | null }) {
  const isNew = jobId === null;
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const jobs = useDB((s) => s.jobs);
  const companies = useDB((s) => s.companies);
  const createJob = useDB((s) => s.createJob);
  const updateJob = useDB((s) => s.updateJob);
  const deleteJob = useDB((s) => s.deleteJob);

  const existing = jobId ? jobs.find((j) => j.id === jobId) : undefined;
  const missing = Boolean(jobId) && !existing;

  useDocumentTitle(isNew ? 'Post a job' : existing ? `Edit ${existing.title}` : 'Job not found');

  const [values, setValues] = useState<JobFormValues>(() =>
    initialJobValues(existing, companies, searchParams.get('company')),
  );
  const [baseline, setBaseline] = useState<string>(() => JSON.stringify(values));
  const [slugTouched, setSlugTouched] = useState<boolean>(() => Boolean(existing));
  const [attempted, setAttempted] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const formTopRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => allCategories(jobs), [jobs]);
  const skillSuggestions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of jobs) for (const skill of job.skills) counts.set(skill, (counts.get(skill) ?? 0) + 1);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12)
      .map(([skill]) => skill);
  }, [jobs]);

  const errors = useMemo<Record<string, string>>(
    () => (attempted ? validateJobForm(values, { jobs, companies, ignoreId: existing?.id }) : {}),
    [attempted, values, jobs, companies, existing?.id],
  );

  const isDirty = JSON.stringify(values) !== baseline;
  // Slugs already claimed by other jobs — used to auto-suffix generated slugs so
  // "Regenerate" (or typing a title that matches an existing role) never hands back a colliding slug.
  const takenSlugs = useMemo(
    () => jobs.map((j) => j.slug).filter((s) => s !== existing?.slug),
    [jobs, existing?.slug],
  );
  const generatedSlug = (title: string) => {
    const base = slugFromTitle(title);
    return base ? uniqueSlug(base, takenSlugs, 'job') : '';
  };
  const selectedCompany = companies.find((c) => c.id === values.companyId);
  const missingCompany = Boolean(values.companyId) && !selectedCompany;
  const companyName = selectedCompany?.name ?? (missingCompany ? 'Missing company' : 'Your company');

  const salaryPreview = formatSalaryCompact({
    salaryMin: values.salaryMin,
    salaryMax: values.salaryMax,
    currency: values.currency,
    salaryPeriod: values.salaryPeriod,
  });
  const closing = values.closingAt ? closingInfo(values.closingAt) : null;

  function update<K extends keyof JobFormValues>(key: K, value: JobFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  if (missing) {
    return (
      <>
        <AdminPageHeader
          title="Job not found"
          breadcrumb={
            <Link to="/admin/jobs" className="link">
              Jobs
            </Link>
          }
        />
        <EmptyState
          icon={SearchX}
          title="This job no longer exists"
          description="It may have been deleted, or the link is out of date. Head back to the jobs list to pick another role."
          action={
            <Link to="/admin/jobs" className="btn btn-primary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to jobs
            </Link>
          }
        />
      </>
    );
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    const nextErrors = validateJobForm(values, { jobs, companies, ignoreId: existing?.id });
    if (hasErrors(nextErrors)) {
      const count = Object.keys(nextErrors).length;
      toast.error(
        'This job isn’t ready to save yet',
        `${count} field${count === 1 ? ' needs' : 's need'} attention. Check the highlighted fields below.`,
      );
      formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const title = values.title.trim();
    if (existing) {
      updateJob(existing.id, values);
      setBaseline(JSON.stringify(values));
      const suffix =
        values.status === 'published'
          ? ' It is live on the public site.'
          : values.status === 'draft'
            ? ' Saved as a draft — hidden from the public site.'
            : ' Archived — removed from public listings.';
      toast.success('Job updated', `“${title}” was saved.${suffix}`);
    } else {
      const created = createJob(values);
      toast.success(
        values.status === 'published' ? 'Job published' : values.status === 'draft' ? 'Draft saved' : 'Job archived',
        values.status === 'published'
          ? `“${title}” is now live on the public site.`
          : `“${title}” was created. You can publish it whenever you’re ready.`,
      );
      navigate(`/admin/jobs/${created.id}/edit`, { replace: true });
    }
  };

  const handleDelete = () => {
    if (!existing) return;
    const title = existing.title;
    deleteJob(existing.id);
    setDeleteOpen(false);
    toast.success('Job deleted', `“${title}” and its saved-job links were removed.`);
    navigate('/admin/jobs', { replace: true });
  };

  const statusOptions: SegmentedOption<JobStatus>[] = [
    { value: 'published', label: 'Published', description: 'Live on the public site and open for applications.', icon: Send },
    { value: 'draft', label: 'Draft', description: 'Only visible here in the employer studio.', icon: FilePenLine },
    { value: 'archived', label: 'Archived', description: 'Hidden from listings; its page shows a closed notice.', icon: Archive },
  ];

  return (
    <>
      <AdminPageHeader
        title={isNew ? 'Post a new job' : 'Edit job'}
        description={
          isNew
            ? 'Fill in the role details, preview how the salary reads, then publish when it looks right.'
            : 'Changes go live on the public site as soon as you save a published job.'
        }
        breadcrumb={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <Link to="/admin/jobs" className="link">
              Jobs
            </Link>
            <span aria-hidden="true">/</span>
            <span className="max-w-[240px] truncate text-slate-600 sm:max-w-md">
              {isNew ? 'New job' : existing?.title}
            </span>
          </span>
        }
        actions={
          <>
            {existing?.status === 'published' ? (
              <a
                href={`/jobs/${existing.slug}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                View public page
              </a>
            ) : null}
            {existing ? <JobStatusBadge status={existing.status} className="hidden sm:inline-flex" /> : null}
          </>
        }
      />

      <div ref={formTopRef} className="scroll-mt-24">
        {attempted && hasErrors(errors) ? (
          <div className="mb-5">
            <ErrorSummary errors={errors} title="Please fix these fields before saving" />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="grid items-start gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_340px] lg:pb-0">
          <div className="min-w-0 space-y-5">
            {/* Role basics */}
            <section className="card p-5 sm:p-6" aria-labelledby="job-basics-heading">
              <div className="mb-5">
                <h2 id="job-basics-heading" className="text-base font-bold text-slate-950">
                  Role basics
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">The essentials candidates see first in search and on cards.</p>
              </div>

              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Job title" htmlFor="job-title" required error={errors.title}>
                    <input
                      id="job-title"
                      type="text"
                      value={values.title}
                      onChange={(event) => {
                        const title = event.target.value;
                        setValues((prev) => ({
                          ...prev,
                          title,
                          slug: slugTouched ? prev.slug : generatedSlug(title),
                        }));
                      }}
                      placeholder="e.g. Senior Frontend Engineer"
                      className="input"
                      autoComplete="off"
                      aria-required="true"
                      aria-invalid={errors.title ? true : undefined}
                      aria-describedby={describedBy('job-title', errors.title)}
                    />
                  </Field>

                  <Field label="Category" htmlFor="job-category" required error={errors.category}>
                    <input
                      id="job-category"
                      type="text"
                      list="job-category-options"
                      value={values.category}
                      onChange={(event) => update('category', event.target.value)}
                      placeholder="e.g. Technology"
                      className="input"
                      autoComplete="off"
                      aria-required="true"
                      aria-invalid={errors.category ? true : undefined}
                      aria-describedby={describedBy('job-category', errors.category, 'Pick an existing category or type a new one.')}
                    />
                    <datalist id="job-category-options">
                      {categories.map((category) => (
                        <option key={category} value={category} />
                      ))}
                    </datalist>
                  </Field>
                </div>

                {categories.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-medium text-slate-500">Existing categories:</span>
                    {categories.map((category) => {
                      const active = values.category.trim() === category;
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => update('category', category)}
                          aria-pressed={active}
                          className={cn(
                            'rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                            active
                              ? 'bg-brand text-brand-contrast'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900',
                          )}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <Field
                  label="Job slug"
                  htmlFor="job-slug"
                  required
                  error={errors.slug}
                  hint={
                    <>
                      Public link: <span className="font-medium text-slate-600">/jobs/{values.slug || 'your-job-slug'}</span>
                    </>
                  }
                >
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="job-slug"
                      type="text"
                      value={values.slug}
                      onChange={(event) => {
                        setSlugTouched(true);
                        update('slug', event.target.value.toLowerCase().replace(/\s+/g, '-'));
                      }}
                      placeholder="senior-frontend-engineer"
                      className="input font-mono text-[13px] sm:flex-1"
                      autoComplete="off"
                      spellCheck={false}
                      aria-required="true"
                      aria-invalid={errors.slug ? true : undefined}
                      aria-describedby={describedBy('job-slug', errors.slug, true)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary shrink-0"
                      onClick={() => {
                        update('slug', generatedSlug(values.title));
                        setSlugTouched(true);
                      }}
                      disabled={!values.title.trim()}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Regenerate
                    </button>
                  </div>
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Hiring company"
                    htmlFor="job-company"
                    required
                    error={errors.companyId}
                    hint={
                      companies.length > 0 ? (
                        <>
                          Not listed yet?{' '}
                          <a href="/admin/companies?new=1" target="_blank" rel="noreferrer" className="link">
                            Add a company
                          </a>{' '}
                          (opens in a new tab so your draft here is kept).
                        </>
                      ) : undefined
                    }
                  >
                    <select
                      id="job-company"
                      value={values.companyId}
                      onChange={(event) => update('companyId', event.target.value)}
                      className="select"
                      aria-required="true"
                      aria-invalid={errors.companyId ? true : undefined}
                      aria-describedby={describedBy('job-company', errors.companyId, companies.length > 0 ? true : undefined)}
                    >
                      <option value="">Select a company…</option>
                      {companies.map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                      {missingCompany ? (
                        <option value={values.companyId}>Missing company ({values.companyId})</option>
                      ) : null}
                    </select>
                  </Field>

                  <Field
                    label="Location"
                    htmlFor="job-location"
                    required
                    error={errors.location}
                    hint="City and province, e.g. Jakarta Selatan or Bandung."
                  >
                    <input
                      id="job-location"
                      type="text"
                      value={values.location}
                      onChange={(event) => update('location', event.target.value)}
                      placeholder="e.g. Jakarta"
                      className="input"
                      autoComplete="off"
                      aria-required="true"
                      aria-invalid={errors.location ? true : undefined}
                      aria-describedby={describedBy('job-location', errors.location, true)}
                    />
                  </Field>
                </div>

                {companies.length === 0 ? (
                  <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-start gap-2 text-sm leading-relaxed text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>You need at least one company before a job can be saved. Add one in a new tab and come back here.</span>
                    </p>
                    <a
                      href="/admin/companies?new=1"
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm shrink-0"
                    >
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                      Add a company
                    </a>
                  </div>
                ) : missingCompany ? (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-relaxed text-rose-800" role="alert">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      The company linked to this job no longer exists. Choose another company from the list above — the job
                      can’t be saved until you do.
                    </span>
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Employment type" htmlFor="job-type" error={errors.type}>
                    <select id="job-type" value={values.type} onChange={(event) => update('type', event.target.value as JobFormValues['type'])} className="select">
                      {JOB_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Work mode" htmlFor="job-mode" error={errors.workMode}>
                    <select
                      id="job-mode"
                      value={values.workMode}
                      onChange={(event) => update('workMode', event.target.value as JobFormValues['workMode'])}
                      className="select"
                    >
                      {WORK_MODES.map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Experience level" htmlFor="job-experience" error={errors.experience}>
                    <select
                      id="job-experience"
                      value={values.experience}
                      onChange={(event) => update('experience', event.target.value as JobFormValues['experience'])}
                      className="select"
                    >
                      {EXPERIENCE_LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>
            </section>

            {/* Compensation */}
            <section className="card p-5 sm:p-6" aria-labelledby="job-salary-heading">
              <div className="mb-5">
                <h2 id="job-salary-heading" className="text-base font-bold text-slate-950">
                  Salary &amp; closing date
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">Optional, but transparent pay helps the right people apply.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Minimum" htmlFor="job-salary-min" optional error={errors.salaryMin}>
                  <input
                    id="job-salary-min"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={values.salaryMin ?? ''}
                    onChange={(event) => update('salaryMin', parseNullableNumber(event.target.value))}
                    placeholder={values.currency === 'IDR' ? '12000000' : '4000'}
                    className="input tabular-nums"
                    aria-invalid={errors.salaryMin ? true : undefined}
                    aria-describedby={describedBy('job-salary-min', errors.salaryMin)}
                  />
                </Field>
                <Field label="Maximum" htmlFor="job-salary-max" optional error={errors.salaryMax}>
                  <input
                    id="job-salary-max"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={values.salaryMax ?? ''}
                    onChange={(event) => update('salaryMax', parseNullableNumber(event.target.value))}
                    placeholder={values.currency === 'IDR' ? '18000000' : '6500'}
                    className="input tabular-nums"
                    aria-invalid={errors.salaryMax ? true : undefined}
                    aria-describedby={describedBy('job-salary-max', errors.salaryMax)}
                  />
                </Field>
                <Field label="Currency" htmlFor="job-currency" error={errors.currency}>
                  <select
                    id="job-currency"
                    value={values.currency}
                    onChange={(event) => update('currency', event.target.value as JobFormValues['currency'])}
                    className="select"
                  >
                    {CURRENCIES.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Per" htmlFor="job-period" error={errors.salaryPeriod}>
                  <select
                    id="job-period"
                    value={values.salaryPeriod}
                    onChange={(event) => update('salaryPeriod', event.target.value as JobFormValues['salaryPeriod'])}
                    className="select"
                  >
                    {SALARY_PERIODS.map((period) => (
                      <option key={period} value={period}>
                        {period === 'month' ? 'Month' : period === 'year' ? 'Year' : period === 'hour' ? 'Hour' : 'Project'}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="mt-4 flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Card preview</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {salaryPreview ?? (values.currency === 'IDR' ? 'Salary not disclosed' : `Salary not disclosed (${values.currency})`)}
                  </p>
                  {salaryPreview && !errors.salaryMin && !errors.salaryMax ? (
                    <p className="mt-0.5 text-xs text-slate-500">{formatSalaryFull(values)}</p>
                  ) : (
                    <p className="mt-0.5 text-xs text-slate-500">Enter a minimum or maximum to show pay on the job card.</p>
                  )}
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <Field
                  label="Closing date"
                  htmlFor="job-closing"
                  optional
                  error={errors.closingAt}
                  hint={
                    closing
                      ? closing.tone === 'closed'
                        ? `${closing.label}. ${values.status === 'published' ? 'Published jobs need a future date — pick a new one or clear it.' : 'Draft and archived jobs can keep a past date.'}`
                        : closing.label
                      : 'Applications stay open until you archive the job if no date is set.'
                  }
                >
                  <input
                    id="job-closing"
                    type="date"
                    value={dateInputValue(values.closingAt)}
                    onChange={(event) => update('closingAt', dateInputToISO(event.target.value))}
                    className="input"
                    aria-invalid={errors.closingAt ? true : undefined}
                    aria-describedby={describedBy('job-closing', errors.closingAt, true)}
                  />
                </Field>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => update('closingAt', daysFromNowISO(14))}>
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    +14 days
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => update('closingAt', daysFromNowISO(30))}>
                    +30 days
                  </button>
                  {values.closingAt ? (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => update('closingAt', null)}>
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Description */}
            <section className="card p-5 sm:p-6" aria-labelledby="job-description-heading">
              <div className="mb-5">
                <h2 id="job-description-heading" className="text-base font-bold text-slate-950">
                  Description &amp; requirements
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">Tell candidates what the job is, what they’ll own, and what they need.</p>
              </div>

              <div className="space-y-4">
                <Field
                  label="Short summary"
                  htmlFor="job-summary"
                  required
                  error={errors.summary}
                  hint="Appears on job cards and in search results — keep it clear and specific."
                  labelExtra={`${values.summary.trim().length}/280`}
                >
                  <textarea
                    id="job-summary"
                    value={values.summary}
                    onChange={(event) => update('summary', event.target.value)}
                    rows={3}
                    placeholder="One or two sentences on what the role is and why it’s exciting."
                    className="textarea"
                    aria-required="true"
                    aria-invalid={errors.summary ? true : undefined}
                    aria-describedby={describedBy('job-summary', errors.summary, true)}
                  />
                </Field>

                <Field
                  label="Role description"
                  htmlFor="job-description"
                  required
                  error={errors.description}
                  hint="Describe the team, the day-to-day work, and how this role fits into the company."
                >
                  <textarea
                    id="job-description"
                    value={values.description}
                    onChange={(event) => update('description', event.target.value)}
                    rows={8}
                    placeholder="About the role…"
                    className="textarea"
                    aria-required="true"
                    aria-invalid={errors.description ? true : undefined}
                    aria-describedby={describedBy('job-description', errors.description, true)}
                  />
                </Field>

                <ListEditor
                  id="job-responsibilities"
                  label="Responsibilities"
                  required
                  items={values.responsibilities}
                  onChange={(items) => update('responsibilities', items)}
                  placeholder="e.g. Build and ship customer-facing features in React"
                  addLabel="Add responsibility"
                  error={errors.responsibilities}
                />

                <ListEditor
                  id="job-requirements"
                  label="Requirements"
                  required
                  items={values.requirements}
                  onChange={(items) => update('requirements', items)}
                  placeholder="e.g. 4+ years of experience with React and TypeScript"
                  addLabel="Add requirement"
                  error={errors.requirements}
                />

                <ListEditor
                  id="job-benefits"
                  label="Benefits"
                  optional
                  items={values.benefits}
                  onChange={(items) => update('benefits', items)}
                  placeholder="e.g. Hybrid work with flexible hours"
                  addLabel="Add benefit"
                />

                <TagInput
                  id="job-skills"
                  label="Skills & keywords"
                  optional
                  value={values.skills}
                  onChange={(tags) => update('skills', tags)}
                  suggestions={skillSuggestions}
                  placeholder="e.g. React, TypeScript, Design Systems"
                  hint="Press Enter or comma to add. Skills help candidates find this role in search."
                />
              </div>
            </section>

            {/* Media */}
            <section className="card p-5 sm:p-6" aria-labelledby="job-media-heading">
              <div className="mb-5">
                <h2 id="job-media-heading" className="text-base font-bold text-slate-950">
                  Job banner
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Optional cover photo shown at the top of this job’s detail page. Leave empty for the plain layout.
                </p>
              </div>
              <Field
                label="Banner image"
                htmlFor="job-banner-url"
                optional
                error={errors.bannerUrl}
                hint="Upload a wide photo, or paste a full https:// URL — leave empty for no banner."
              >
                <ImagePicker
                  id="job-banner-file"
                  value={values.bannerUrl}
                  onChange={(next) => update('bannerUrl', next)}
                  maxDimension={1600}
                  previewClassName="h-16 w-28"
                  hint="PNG, JPG, WEBP, or SVG · up to 2 MB · resized to 1600px automatically"
                />
                <input
                  id="job-banner-url"
                  type="url"
                  value={values.bannerUrl}
                  onChange={(event) => update('bannerUrl', event.target.value)}
                  placeholder="https://example.com/banner.jpg"
                  className="input mt-2"
                  autoComplete="off"
                  aria-invalid={errors.bannerUrl ? true : undefined}
                  aria-describedby={describedBy('job-banner-url', errors.bannerUrl, true)}
                />
              </Field>
            </section>

            {/* Application options */}
            <section className="card p-5 sm:p-6" aria-labelledby="job-apply-heading">
              <div className="mb-5">
                <h2 id="job-apply-heading" className="text-base font-bold text-slate-950">
                  Application options
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Candidates always apply through Karira’s in-app form. You can also add an external link or email as a
                  secondary option.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="External application URL" htmlFor="job-apply-url" optional error={errors.applyUrl}>
                  <input
                    id="job-apply-url"
                    type="url"
                    value={values.applyUrl}
                    onChange={(event) => update('applyUrl', event.target.value)}
                    placeholder="https://careers.example.com/apply"
                    className="input"
                    autoComplete="off"
                    aria-invalid={errors.applyUrl ? true : undefined}
                    aria-describedby={describedBy('job-apply-url', errors.applyUrl)}
                  />
                </Field>
                <Field label="Application email" htmlFor="job-apply-email" optional error={errors.applyEmail}>
                  <input
                    id="job-apply-email"
                    type="email"
                    value={values.applyEmail}
                    onChange={(event) => update('applyEmail', event.target.value)}
                    placeholder="careers@example.com"
                    className="input"
                    autoComplete="off"
                    aria-invalid={errors.applyEmail ? true : undefined}
                    aria-describedby={describedBy('job-apply-email', errors.applyEmail)}
                  />
                </Field>
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="min-w-0 space-y-5 lg:sticky lg:top-24">
            <section className="card p-5" aria-labelledby="job-publish-heading">
              <h2 id="job-publish-heading" className="text-base font-bold text-slate-950">
                Publishing
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">Choose who can see this job.</p>

              <div className="mt-4">
                <SegmentedControl<JobStatus>
                  name="job-status"
                  value={values.status}
                  onChange={(status) => update('status', status)}
                  options={statusOptions}
                  ariaLabel="Job status"
                  columns={1}
                />
                {errors.status ? (
                  <p className="field-error" role="alert">
                    {errors.status}
                  </p>
                ) : null}
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <Switch
                  checked={values.featured}
                  onChange={(checked) => update('featured', checked)}
                  label="Feature this job"
                  description="Featured published jobs are highlighted on the homepage and at the top of listings."
                />
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Listing preview</p>
                <p className="mt-1.5 break-words text-sm font-bold text-slate-950">
                  {values.title.trim() || 'Untitled role'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {companyName} · {values.location.trim() || 'Location'}
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                  <span className="chip">{values.type}</span>
                  <span className="chip">{values.workMode}</span>
                  <span className="chip">{values.experience}</span>
                </p>
              </div>

              <div className="mt-4 space-y-2">
                <button type="submit" className="btn btn-primary w-full">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {isNew ? (values.status === 'published' ? 'Publish job' : 'Save job') : 'Save changes'}
                </button>
                <Link to="/admin/jobs" className="btn btn-secondary w-full">
                  Cancel
                </Link>
                {isDirty ? (
                  <p className="pt-1 text-center text-xs font-medium text-amber-700" role="status">
                    You have unsaved changes
                  </p>
                ) : (
                  <p className="pt-1 text-center text-xs text-slate-400">
                    {existing ? 'No unsaved changes' : 'Nothing saved yet'}
                  </p>
                )}
              </div>
            </section>

            {existing ? (
              <section className="card border-rose-200/70 p-5" aria-labelledby="job-danger-heading">
                <h2 id="job-danger-heading" className="text-sm font-bold text-slate-950">
                  Danger zone
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Deleting removes the job and its saved-job links permanently. Prefer archiving if you may reopen the role.
                </p>
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm mt-3 w-full"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete this job
                </button>
              </section>
            ) : null}
          </aside>

          {/* Mobile sticky save bar */}
          <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex items-center gap-2.5 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_-18px_rgba(15,23,42,0.35)] backdrop-blur lg:hidden">
            <Link to="/admin/jobs" className="btn btn-secondary flex-1">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary flex-[1.4]">
              <Save className="h-4 w-4" aria-hidden="true" />
              {values.status === 'published' ? 'Save & publish' : 'Save job'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title={existing ? `Delete “${existing.title}”?` : 'Delete job?'}
        description={
          <p>
            This permanently removes the job posting and removes it from anyone’s saved list. Applications already submitted
            for this role are kept for your records. This action cannot be undone.
          </p>
        }
        confirmLabel="Delete job"
        cancelLabel="Keep job"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </>
  );
}

function parseNullableNumber(raw: string): number | null {
  if (raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
