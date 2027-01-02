import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  SearchX,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { readImageFile } from '../../lib/image';
import {
  companyToFormValues,
  emptyCompanyFormValues,
} from '../../lib/forms';
import {
  hasErrors,
  slugFromTitle,
  validateCompanyForm,
  type CompanyFormValues,
} from '../../lib/validation';
import { COMPANY_SIZES, type Company } from '../../types';
import {
  BRAND_COLOR_PRESETS,
  cn,
  isHexColor,
  normalizeHex,
  pluralize,
  safeDate,
  timeAgo,
} from '../../lib/utils';
import {
  describedBy,
  ErrorSummary,
  Field,
  ListEditor,
  Switch,
} from '../../components/ui/Form';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { ImagePicker } from '../../components/ui/ImageField';
import { ActionMenu, type ActionMenuItem } from '../../components/ui/ActionMenu';
import { CompanyLogo } from '../../components/ui/Media';
import { AdminPageHeader, EmptyState } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

const SWATCHES = Array.from(
  new Set(['#2447E0', '#0F766E', '#5B3FD9', '#BE2F4B', '#B45309', '#0E7490', '#1F2937', '#DB2777', ...BRAND_COLOR_PRESETS.map((p) => p.primary)]),
);

export function AdminCompaniesPage() {
  useDocumentTitle('Companies · Employer studio');
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const companies = useDB((s) => s.companies);
  const jobs = useDB((s) => s.jobs);
  const deleteCompany = useDB((s) => s.deleteCompany);
  const setCompanyLogo = useDB((s) => s.setCompanyLogo);

  const [search, setSearch] = useState('');
  const [formState, setFormState] = useState<{ company: Company | null } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);
  const logoTargetRef = useRef<Company | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Quick logo upload straight from the list row (no need to open Edit).
  const requestLogoUpload = (company: Company) => {
    logoTargetRef.current = company;
    logoInputRef.current?.click();
  };

  const handleLogoFile = async (file: File | null | undefined) => {
    const target = logoTargetRef.current;
    if (!file || !target) return;
    try {
      const dataUrl = await readImageFile(file, { maxDimension: 512 });
      setCompanyLogo(target.id, dataUrl);
      toast.success('Logo updated', `“${target.name}” now uses the new logo.`);
    } catch (err) {
      toast.error('Could not read that image', err instanceof Error ? err.message : 'Try a PNG, JPG, or WEBP file.');
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
      logoTargetRef.current = null;
    }
  };

  // Dashboard’s “Add a company” shortcut links here with ?new=1.
  useEffect(() => {
    if (searchParams.get('new') !== '1') return;
    setFormState({ company: null });
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('new');
        return next;
      },
      { replace: true },
    );
  }, [searchParams, setSearchParams]);

  const jobCounts = useMemo(() => {
    const map = new Map<string, { total: number; published: number }>();
    for (const job of jobs) {
      const entry = map.get(job.companyId) ?? { total: 0, published: 0 };
      entry.total += 1;
      if (job.status === 'published') entry.published += 1;
      map.set(job.companyId, entry);
    }
    return map;
  }, [jobs]);

  const sorted = useMemo(
    () =>
      [...companies].sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          (safeDate(b.updatedAt)?.getTime() ?? 0) - (safeDate(a.updatedAt)?.getTime() ?? 0),
      ),
    [companies],
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return sorted;
    return sorted.filter((company) =>
      [company.name, company.industry, company.location, company.slug, company.size].join(' ').toLowerCase().includes(needle),
    );
  }, [sorted, search]);

  const requestDelete = (company: Company) => {
    const linked = jobCounts.get(company.id)?.total ?? 0;
    if (linked > 0) {
      toast.error(
        'Company can’t be deleted yet',
        `${company.name} is still linked to ${pluralize(linked, 'job')}. Reassign or delete ${linked === 1 ? 'that job' : 'those jobs'} first.`,
      );
      return;
    }
    setDeleteTarget(company);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const result = deleteCompany(deleteTarget.id);
    if (result.ok) toast.success('Company deleted', `“${deleteTarget.name}” was removed from your workspace.`);
    else toast.error('Could not delete company', result.error);
    setDeleteTarget(null);
  };

  const menuItems = (company: Company): ActionMenuItem[] => {
    const linked = jobCounts.get(company.id)?.total ?? 0;
    return [
      { label: 'Edit company', icon: Pencil, onSelect: () => setFormState({ company }) },
      { label: 'Upload logo', icon: Upload, onSelect: () => requestLogoUpload(company) },
      { label: 'Post a job here', icon: Briefcase, onSelect: () => navigate(`/admin/jobs/new?company=${encodeURIComponent(company.id)}`) },
      {
        label: 'View public page',
        icon: ExternalLink,
        onSelect: () => window.open(`/companies/${company.slug}`, '_blank', 'noopener,noreferrer'),
      },
      {
        label: linked > 0 ? 'Delete company (has jobs)' : 'Delete company',
        icon: Trash2,
        tone: 'danger',
        separatorBefore: true,
        onSelect: () => requestDelete(company),
      },
    ];
  };

  const hasSearch = search.trim().length > 0;

  return (
    <>
      <AdminPageHeader
        title="Companies"
        description="Company profiles power job cards, company pages, and filters. Edits here update every linked job automatically."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setFormState({ company: null })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add company
          </button>
        }
      />

      <div className="card mb-5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <label htmlFor="admin-companies-search" className="sr-only">
              Search companies
            </label>
            <input
              id="admin-companies-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, industry, location, or slug"
              className="input pl-9"
            />
          </div>
          {hasSearch ? (
            <button type="button" onClick={() => setSearch('')} className="btn btn-ghost btn-sm shrink-0 self-start sm:self-auto">
              <X className="h-4 w-4" aria-hidden="true" />
              Clear
            </button>
          ) : null}
        </div>
      </div>

      {companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies yet"
          description="Add the companies you’re hiring for. You’ll be able to attach jobs to them and they’ll get a public profile page."
          action={
            <button type="button" className="btn btn-primary" onClick={() => setFormState({ company: null })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add your first company
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No companies match your search"
          description={`Nothing matched “${search.trim()}”. Try a shorter keyword or clear the search to see all ${companies.length} companies.`}
          action={
            <button type="button" className="btn btn-primary" onClick={() => setSearch('')}>
              Clear search
            </button>
          }
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-600" aria-live="polite">
            Showing <span className="font-semibold text-slate-900">{filtered.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{companies.length}</span>{' '}
            {companies.length === 1 ? 'company' : 'companies'}
          </p>

          <div className="card overflow-hidden">
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th scope="col" className="table-th">Company</th>
                    <th scope="col" className="table-th">Industry</th>
                    <th scope="col" className="table-th">Location</th>
                    <th scope="col" className="table-th">Jobs</th>
                    <th scope="col" className="table-th">Updated</th>
                    <th scope="col" className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((company) => {
                    const counts = jobCounts.get(company.id) ?? { total: 0, published: 0 };
                    return (
                      <tr key={company.id} className="transition-colors hover:bg-slate-50/60">
                        <td className="table-td max-w-[300px]">
                          <div className="flex items-center gap-3">
                            <CompanyLogo company={company} size="md" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setFormState({ company })}
                                  className="truncate text-left font-semibold text-slate-950 transition-colors hover:text-brand-strong"
                                >
                                  {company.name}
                                </button>
                                {company.featured ? (
                                  <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured company" />
                                ) : null}
                              </div>
                              <p className="mt-0.5 truncate font-mono text-xs text-slate-500">/{company.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-td max-w-[180px] truncate">{company.industry}</td>
                        <td className="table-td max-w-[160px] truncate">{company.location}</td>
                        <td className="table-td whitespace-nowrap">
                          {counts.total > 0 ? (
                            <span className="text-sm">
                              <span className="font-semibold text-slate-900">{counts.published}</span>
                              <span className="text-slate-500"> live · {counts.total} total</span>
                            </span>
                          ) : (
                            <span className="text-sm text-slate-400">No jobs</span>
                          )}
                        </td>
                        <td className="table-td whitespace-nowrap text-sm text-slate-500">{timeAgo(company.updatedAt)}</td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormState({ company })}>
                              Edit
                            </button>
                            <ActionMenu items={menuItems(company)} label={`Actions for ${company.name}`} />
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
              {filtered.map((company) => {
                const counts = jobCounts.get(company.id) ?? { total: 0, published: 0 };
                return (
                  <li key={company.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <CompanyLogo company={company} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1.5">
                          <button
                            type="button"
                            onClick={() => setFormState({ company })}
                            className="text-left text-sm font-bold leading-snug text-slate-950 hover:text-brand-strong"
                          >
                            {company.name}
                          </button>
                          {company.featured ? (
                            <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured company" />
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {company.industry} · {company.location}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-500">
                          {counts.total > 0 ? `${counts.published} live · ${counts.total} total jobs` : 'No jobs yet'} · updated{' '}
                          {timeAgo(company.updatedAt)}
                        </p>
                      </div>
                      <ActionMenu items={menuItems(company)} label={`Actions for ${company.name}`} triggerClassName="-mr-1.5 -mt-1" />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <button type="button" className="btn btn-secondary btn-sm flex-1" onClick={() => setFormState({ company })}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit company
                      </button>
                      <a
                        href={`/companies/${company.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost btn-sm"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}

      {formState ? (
        <CompanyFormModal
          key={formState.company?.id ?? 'new'}
          company={formState.company}
          onClose={() => setFormState(null)}
        />
      ) : null}

      {/* Quick logo upload target — triggered from a row’s ActionMenu. */}
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Upload company logo"
        onChange={(event) => void handleLogoFile(event.target.files?.[0])}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete “${deleteTarget.name}”?` : 'Delete company?'}
        description={
          <p>
            This permanently removes the company profile and its public page. It has no linked jobs, so nothing else will be
            affected. This action cannot be undone.
          </p>
        }
        confirmLabel="Delete company"
        cancelLabel="Keep company"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Create / edit modal                                                       */
/* -------------------------------------------------------------------------- */

function CompanyFormModal({ company, onClose }: { company: Company | null; onClose: () => void }) {
  const toast = useToast();
  const companies = useDB((s) => s.companies);
  const createCompany = useDB((s) => s.createCompany);
  const updateCompany = useDB((s) => s.updateCompany);

  const [values, setValues] = useState<CompanyFormValues>(() =>
    company ? companyToFormValues(company) : emptyCompanyFormValues(),
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(company));
  const [attempted, setAttempted] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const errors = useMemo<Record<string, string>>(
    () => (attempted ? validateCompanyForm(values, { companies, ignoreId: company?.id }) : {}),
    [attempted, values, companies, company?.id],
  );

  function update<K extends keyof CompanyFormValues>(key: K, value: CompanyFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    const nextErrors = validateCompanyForm(values, { companies, ignoreId: company?.id });
    if (hasErrors(nextErrors)) {
      const count = Object.keys(nextErrors).length;
      toast.error('Please fix the highlighted fields', `${count} field${count === 1 ? ' needs' : 's need'} attention before saving.`);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (company) {
      updateCompany(company.id, values);
      toast.success(
        'Company updated',
        `“${values.name.trim()}” was saved. Its profile and every linked job now show the new details.`,
      );
    } else {
      createCompany(values);
      toast.success('Company added', `“${values.name.trim()}” is ready — you can now attach jobs to it.`);
    }
    onClose();
  };

  const previewColor = isHexColor(values.brandColor) ? normalizeHex(values.brandColor) : '#2447E0';
  const previewCompany = {
    name: values.name.trim() || 'Company name',
    brandColor: previewColor,
    logoUrl: values.logoUrl.trim(),
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={company ? `Edit ${company.name}` : 'Add a company'}
      description={
        company
          ? 'Changes apply everywhere this company appears — job cards, job pages, and its public profile.'
          : 'Create a profile for the company you’re hiring for. You can add jobs to it right after.'
      }
      footer={
        <>
          <button type="button" className="btn btn-secondary sm:min-w-[96px]" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="company-form" className="btn btn-primary sm:min-w-[150px]">
            {company ? 'Save changes' : 'Add company'}
          </button>
        </>
      }
    >
      <div ref={topRef} className="scroll-mt-4">
        {attempted && hasErrors(errors) ? (
          <div className="mb-5">
            <ErrorSummary errors={errors} title="Please fix these fields before saving" />
          </div>
        ) : null}

        <form id="company-form" onSubmit={submit} noValidate className="space-y-5">
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <CompanyLogo company={previewCompany} size="xl" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-950">{previewCompany.name}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                This is how the logo appears on cards and job pages. Without a logo URL, Karira shows a monogram in the brand
                color. If an image fails to load, the monogram is used automatically.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name" htmlFor="company-name" required error={errors.name}>
              <input
                id="company-name"
                type="text"
                value={values.name}
                onChange={(event) => {
                  const name = event.target.value;
                  setValues((prev) => ({ ...prev, name, slug: slugTouched ? prev.slug : slugFromTitle(name) }));
                }}
                placeholder="e.g. Nusantara Digital"
                className="input"
                autoComplete="off"
                aria-required="true"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy('company-name', errors.name)}
              />
            </Field>
            <Field
              label="Company slug"
              htmlFor="company-slug"
              required
              error={errors.slug}
              hint={
                <>
                  Public link: <span className="font-medium text-slate-600">/companies/{values.slug || 'company-slug'}</span>
                </>
              }
            >
              <input
                id="company-slug"
                type="text"
                value={values.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  update('slug', event.target.value.toLowerCase().replace(/\s+/g, '-'));
                }}
                placeholder="nusantara-digital"
                className="input font-mono text-[13px]"
                autoComplete="off"
                spellCheck={false}
                aria-required="true"
                aria-invalid={errors.slug ? true : undefined}
                aria-describedby={describedBy('company-slug', errors.slug, true)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Industry" htmlFor="company-industry" required error={errors.industry}>
              <input
                id="company-industry"
                type="text"
                value={values.industry}
                onChange={(event) => update('industry', event.target.value)}
                placeholder="e.g. Technology"
                className="input"
                autoComplete="off"
                aria-required="true"
                aria-invalid={errors.industry ? true : undefined}
              />
            </Field>
            <Field label="Headquarters" htmlFor="company-location" required error={errors.location}>
              <input
                id="company-location"
                type="text"
                value={values.location}
                onChange={(event) => update('location', event.target.value)}
                placeholder="e.g. Jakarta"
                className="input"
                autoComplete="off"
                aria-required="true"
                aria-invalid={errors.location ? true : undefined}
              />
            </Field>
            <Field label="Company size" htmlFor="company-size" required error={errors.size}>
              <select
                id="company-size"
                value={values.size}
                onChange={(event) => update('size', event.target.value)}
                className="select"
                aria-required="true"
                aria-invalid={errors.size ? true : undefined}
              >
                <option value="">Select size…</option>
                {COMPANY_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size} employees
                  </option>
                ))}
                {values.size && !(COMPANY_SIZES as readonly string[]).includes(values.size) ? (
                  <option value={values.size}>{values.size} employees</option>
                ) : null}
              </select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Founded" htmlFor="company-founded" optional error={errors.founded} hint="Four-digit year, e.g. 2014.">
              <input
                id="company-founded"
                type="number"
                inputMode="numeric"
                min={1800}
                max={new Date().getFullYear()}
                step={1}
                value={values.founded ?? ''}
                onChange={(event) => {
                  const raw = event.target.value;
                  update('founded', raw === '' ? null : Number(raw));
                }}
                placeholder="2014"
                className="input tabular-nums"
                aria-invalid={errors.founded ? true : undefined}
                aria-describedby={describedBy('company-founded', errors.founded, true)}
              />
            </Field>
            <Field label="Website" htmlFor="company-website" optional error={errors.website}>
              <input
                id="company-website"
                type="url"
                value={values.website}
                onChange={(event) => update('website', event.target.value)}
                placeholder="https://example.com"
                className="input"
                autoComplete="off"
                aria-invalid={errors.website ? true : undefined}
              />
            </Field>
            <Field label="Careers email" htmlFor="company-email" optional error={errors.email}>
              <input
                id="company-email"
                type="email"
                value={values.email}
                onChange={(event) => update('email', event.target.value)}
                placeholder="careers@example.com"
                className="input"
                autoComplete="off"
                aria-invalid={errors.email ? true : undefined}
              />
            </Field>
          </div>

          <Field
            label="About the company"
            htmlFor="company-about"
            required
            error={errors.about}
            hint="Shown on the company profile and in the “About” section of job pages."
            labelExtra={`${values.about.trim().length} characters`}
          >
            <textarea
              id="company-about"
              value={values.about}
              onChange={(event) => update('about', event.target.value)}
              rows={4}
              placeholder="What does the company do, and why would someone want to join?"
              className="textarea"
              aria-required="true"
              aria-invalid={errors.about ? true : undefined}
              aria-describedby={describedBy('company-about', errors.about, true)}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <ListEditor
              id="company-culture"
              label="Culture & values"
              optional
              items={values.culture}
              onChange={(items) => update('culture', items)}
              placeholder="e.g. Ship small, learn fast"
              addLabel="Add value"
            />
            <ListEditor
              id="company-benefits"
              label="Perks & benefits"
              optional
              items={values.benefits}
              onChange={(items) => update('benefits', items)}
              placeholder="e.g. Hybrid work with flexible hours"
              addLabel="Add benefit"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="text-[13px] font-semibold text-slate-800">Brand &amp; logo</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field
                label="Brand color"
                htmlFor="company-color"
                required
                error={errors.brandColor}
                hint="Used for the monogram and the generated banner (when no banner photo is uploaded)."
              >
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={previewColor}
                    onChange={(event) => update('brandColor', event.target.value.toUpperCase())}
                    className="h-11 w-12 shrink-0 cursor-pointer rounded-[var(--app-radius-control)] border border-slate-200 bg-white p-1"
                    aria-label="Pick brand color"
                  />
                  <input
                    id="company-color"
                    type="text"
                    value={values.brandColor}
                    onChange={(event) => update('brandColor', event.target.value)}
                    placeholder="#2447E0"
                    className="input font-mono text-[13px]"
                    autoComplete="off"
                    spellCheck={false}
                    aria-required="true"
                    aria-invalid={errors.brandColor ? true : undefined}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {SWATCHES.map((swatch) => {
                    const active = previewColor.toLowerCase() === swatch.toLowerCase();
                    return (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => update('brandColor', swatch)}
                        className={cn(
                          'h-7 w-7 rounded-full border-2 transition-transform hover:scale-110',
                          active ? 'border-slate-900 ring-2 ring-slate-900/15' : 'border-white shadow-[0_0_0_1px_rgba(15,23,42,0.15)]',
                        )}
                        style={{ backgroundColor: swatch }}
                        aria-label={`Use color ${swatch}`}
                        aria-pressed={active}
                      />
                    );
                  })}
                </div>
              </Field>
              <Field
                label="Banner image"
                htmlFor="company-cover-url"
                optional
                error={errors.coverUrl}
                hint="Shown at the top of the public company page. Upload a wide photo, or paste a full https:// URL — leave empty for the generated color banner."
              >
                <ImagePicker
                  id="company-cover-file"
                  value={values.coverUrl}
                  onChange={(next) => update('coverUrl', next)}
                  maxDimension={1600}
                  previewClassName="h-16 w-28"
                  hint="PNG, JPG, WEBP, or SVG · up to 2 MB · resized to 1600px automatically"
                />
                <input
                  id="company-cover-url"
                  type="url"
                  value={values.coverUrl}
                  onChange={(event) => update('coverUrl', event.target.value)}
                  placeholder="https://example.com/banner.jpg"
                  className="input mt-2"
                  autoComplete="off"
                  aria-invalid={errors.coverUrl ? true : undefined}
                  aria-describedby={describedBy('company-cover-url', errors.coverUrl, true)}
                />
              </Field>
              <Field
                label="Logo image"
                htmlFor="company-logo-url"
                optional
                error={errors.logoUrl}
                hint="Upload a square image, or paste a full https:// URL. Leave empty to use the monogram."
              >
                <ImagePicker
                  id="company-logo-file"
                  value={values.logoUrl}
                  onChange={(next) => update('logoUrl', next)}
                  maxDimension={512}
                  previewClassName="h-16 w-16"
                />
                <input
                  id="company-logo-url"
                  type="url"
                  value={values.logoUrl}
                  onChange={(event) => update('logoUrl', event.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="input mt-2"
                  autoComplete="off"
                  aria-invalid={errors.logoUrl ? true : undefined}
                  aria-describedby={describedBy('company-logo-url', errors.logoUrl, true)}
                />
              </Field>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-4">
              <Switch
                checked={values.featured}
                onChange={(checked) => update('featured', checked)}
                label="Feature on the homepage"
                description="Featured companies appear in the “Featured companies” section on the public homepage."
              />
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}
