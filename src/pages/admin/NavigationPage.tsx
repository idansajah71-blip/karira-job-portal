import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { emptyNavFormValues, navToFormValues } from '../../lib/forms';
import { hasErrors, validateNavForm, type NavFormValues } from '../../lib/validation';
import type { NavItem } from '../../types';
import { cn } from '../../lib/utils';
import {
  describedBy,
  ErrorSummary,
  Field,
  Switch,
} from '../../components/ui/Form';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { Logo } from '../../components/ui/Media';
import { AdminPageHeader, EmptyState } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

const MAX_NAV_ITEMS = 8;

const QUICK_LINKS: Array<{ label: string; href: string }> = [
  { label: 'Home', href: '/' },
  { label: 'Jobs', href: '/jobs' },
  { label: 'Companies', href: '/companies' },
  { label: 'Career Journal', href: '/articles' },
  { label: 'Saved jobs', href: '/saved' },
];

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href.trim());
}

export function NavigationPage() {
  useDocumentTitle('Navigation · Employer studio');
  const toast = useToast();
  const navItems = useDB((s) => s.navItems);
  const updateNavItem = useDB((s) => s.updateNavItem);
  const deleteNavItem = useDB((s) => s.deleteNavItem);
  const moveNavItem = useDB((s) => s.moveNavItem);
  const resetNav = useDB((s) => s.resetNav);

  const [formState, setFormState] = useState<{ item: NavItem | null } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NavItem | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const visibleItems = useMemo(() => navItems.filter((item) => item.visible), [navItems]);
  const atLimit = navItems.length >= MAX_NAV_ITEMS;

  const toggleVisible = (item: NavItem, visible: boolean) => {
    updateNavItem(item.id, { ...navToFormValues(item), visible });
    if (visible) toast.success('Link shown in header', `“${item.label}” is visible on the public site.`);
    else toast.info('Link hidden from header', `“${item.label}” stays configured here but won’t appear on the public site.`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const label = deleteTarget.label;
    deleteNavItem(deleteTarget.id);
    setDeleteTarget(null);
    toast.success('Link removed', `“${label}” was removed from the header.`);
  };

  const confirmReset = () => {
    resetNav();
    setResetOpen(false);
    toast.success('Navigation reset', 'The header links are back to Karira’s defaults.');
  };

  return (
    <>
      <AdminPageHeader
        title="Navigation"
        description="Choose which links appear in the public header, the order they show in, and where they point. Changes apply immediately."
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset defaults
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setFormState({ item: null })}
              disabled={atLimit}
              title={atLimit ? `You can have up to ${MAX_NAV_ITEMS} links` : undefined}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add link
            </button>
          </>
        }
      />

      {/* Header preview */}
      <section className="card mb-5 overflow-hidden" aria-labelledby="nav-preview-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
          <div>
            <h2 id="nav-preview-heading" className="text-sm font-bold text-slate-950">
              Header preview
            </h2>
            <p className="text-xs text-slate-500">
              {visibleItems.length} visible {visibleItems.length === 1 ? 'link' : 'links'}
              {navItems.length - visibleItems.length > 0 ? ` · ${navItems.length - visibleItems.length} hidden` : ''}
            </p>
          </div>
          <span className="badge badge-neutral">Public site</span>
        </div>
        <div className="bg-slate-50/70 p-4 sm:p-5">
          <div className="rounded-[var(--app-radius-card)] border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <Logo />
              {visibleItems.length > 0 ? (
                <nav aria-label="Header preview links" className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1">
                  {visibleItems.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-slate-600"
                    >
                      {item.label}
                      {isExternalHref(item.href) ? (
                        <ExternalLink className="h-3 w-3 text-slate-400" aria-label="Opens in a new tab" />
                      ) : null}
                    </span>
                  ))}
                </nav>
              ) : (
                <p className="text-sm text-slate-500">No visible links — visitors will only see the logo and action buttons.</p>
              )}
              <span className="btn btn-primary btn-sm pointer-events-none">Post a job</span>
            </div>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
            Desktop header shown. On smaller screens, the same links appear inside the mobile menu in this order. Links to other
            websites open in a new tab.
          </p>
        </div>
      </section>

      <div className="mb-5 flex items-start gap-3 rounded-[var(--app-radius-card)] border border-brand/20 bg-brand-softer p-4 sm:p-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-brand-strong shadow-sm">
          <Info className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="min-w-0 text-sm leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-950">Links are saved as you edit.</span> Reordering, hiding, or renaming a link
          updates the public header right away — open the public site in another tab to see it live.{' '}
          {atLimit
            ? `You’ve reached the limit of ${MAX_NAV_ITEMS} links. Remove one to add another.`
            : `You can add up to ${MAX_NAV_ITEMS} links (${visibleItems.length} visible now).`}
        </p>
      </div>

      {navItems.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No navigation links yet"
          description="Add links like Jobs, Companies, or Career Journal so visitors can move around your site. You can also restore the defaults."
          action={
            <>
              <button type="button" className="btn btn-primary" onClick={() => setFormState({ item: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add your first link
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setResetOpen(true)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Restore defaults
              </button>
            </>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <p className="text-sm text-slate-600">
              <span className="font-semibold text-slate-900">{navItems.length}</span> of {MAX_NAV_ITEMS} links used ·{' '}
              <span className="font-semibold text-slate-900">{visibleItems.length}</span> visible
            </p>
            <p className="text-xs text-slate-500">Order here = order in the header</p>
          </div>

          <ol className="divide-y divide-slate-100">
            {navItems.map((item, index) => (
              <li key={item.id} className={cn('p-4 transition-colors sm:px-5', !item.visible && 'bg-slate-50/60')}>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-100 text-xs font-bold tabular-nums text-slate-600"
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className={cn('font-semibold', item.visible ? 'text-slate-950' : 'text-slate-500')}>{item.label}</p>
                        {isExternalHref(item.href) ? (
                          <span className="badge badge-violet">
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            External
                          </span>
                        ) : null}
                        {!item.visible ? <span className="badge badge-warning">Hidden</span> : null}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 break-all text-xs text-slate-500">
                        <Link2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="font-mono text-[11px] text-slate-600">{item.href}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pl-11 lg:shrink-0 lg:pl-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.visible}
                      onClick={() => toggleVisible(item, !item.visible)}
                      className="mr-1 inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                      aria-label={`${item.visible ? 'Hide' : 'Show'} ${item.label} in the header`}
                    >
                      <span
                        className={cn(
                          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
                          item.visible ? 'bg-brand' : 'bg-slate-300',
                        )}
                        aria-hidden="true"
                      >
                        <span
                          className={cn(
                            'inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform',
                            item.visible ? 'translate-x-[18px]' : 'translate-x-0.5',
                          )}
                        />
                      </span>
                      {item.visible ? (
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Visible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Hidden
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm"
                      onClick={() => moveNavItem(item.id, -1)}
                      disabled={index === 0}
                      aria-label={`Move ${item.label} up`}
                    >
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm"
                      onClick={() => moveNavItem(item.id, 1)}
                      disabled={index === navItems.length - 1}
                      aria-label={`Move ${item.label} down`}
                    >
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFormState({ item })}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm text-slate-400 hover:text-rose-600"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.label}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {formState ? (
        <NavFormModal
          key={formState.item?.id ?? 'new'}
          item={formState.item}
          onClose={() => setFormState(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Remove “${deleteTarget.label}” from the header?` : 'Remove link?'}
        description={
          <p>
            The link will disappear from the public header and mobile menu right away. You can add a new link to the same page
            later if you change your mind. Pages that aren’t linked still work if someone has the direct address.
          </p>
        }
        confirmLabel="Remove link"
        cancelLabel="Keep link"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={resetOpen}
        tone="primary"
        title="Reset navigation to defaults?"
        description={
          <p>
            This replaces your current {navItems.length} {navItems.length === 1 ? 'link' : 'links'} with the five default ones: Home,
            Jobs, Companies, Career Journal, and Saved. Changes apply to the public header immediately.
          </p>
        }
        confirmLabel="Reset to defaults"
        cancelLabel="Keep my links"
        onCancel={() => setResetOpen(false)}
        onConfirm={confirmReset}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Add / edit link modal                                                     */
/* -------------------------------------------------------------------------- */

function NavFormModal({ item, onClose }: { item: NavItem | null; onClose: () => void }) {
  const toast = useToast();
  const navItems = useDB((s) => s.navItems);
  const addNavItem = useDB((s) => s.addNavItem);
  const updateNavItem = useDB((s) => s.updateNavItem);

  const [values, setValues] = useState<NavFormValues>(() => (item ? navToFormValues(item) : emptyNavFormValues()));
  const [attempted, setAttempted] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const errors = useMemo<Record<string, string>>(
    () => (attempted ? validateNavForm(values, { items: navItems, ignoreId: item?.id }) : {}),
    [attempted, values, navItems, item?.id],
  );

  function update<K extends keyof NavFormValues>(key: K, value: NavFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    const nextErrors = validateNavForm(values, { items: navItems, ignoreId: item?.id });
    if (hasErrors(nextErrors)) {
      const count = Object.keys(nextErrors).length;
      toast.error('Please fix the highlighted fields', `${count} field${count === 1 ? ' needs' : 's need'} attention before saving.`);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (item) {
      updateNavItem(item.id, values);
      toast.success('Link updated', `“${values.label.trim()}” now points to ${values.href.trim()}.`);
    } else {
      addNavItem(values);
      toast.success('Link added', `“${values.label.trim()}” was added to the end of the navigation.`);
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={item ? `Edit “${item.label}”` : 'Add a navigation link'}
      description={
        item
          ? 'Update the label, destination, or visibility of this header link.'
          : 'Link to a page on your site or to an external careers page.'
      }
      footer={
        <>
          <button type="button" className="btn btn-secondary sm:min-w-[96px]" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="nav-form" className="btn btn-primary sm:min-w-[130px]">
            {item ? 'Save changes' : 'Add link'}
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

        <form id="nav-form" onSubmit={submit} noValidate className="space-y-4">
          <div>
            <p className="field-label">Quick destinations</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_LINKS.map((preset) => {
                const active = values.href.trim() === preset.href;
                return (
                  <button
                    key={preset.href}
                    type="button"
                    onClick={() => {
                      update('href', preset.href);
                      if (!values.label.trim()) update('label', preset.label);
                    }}
                    aria-pressed={active}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                      active ? 'bg-brand text-brand-contrast' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900',
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Field label="Label" htmlFor="nav-label" required error={errors.label} hint="Short and clear — it appears in the header.">
            <input
              id="nav-label"
              type="text"
              value={values.label}
              onChange={(event) => update('label', event.target.value)}
              placeholder="e.g. Career Journal"
              className="input"
              autoComplete="off"
              aria-required="true"
              aria-invalid={errors.label ? true : undefined}
              aria-describedby={describedBy('nav-label', errors.label, true)}
            />
          </Field>

          <Field
            label="Link destination"
            htmlFor="nav-href"
            required
            error={errors.href}
            hint={
              <>
                Use a site path like <span className="font-mono text-[11px] text-slate-600">/jobs</span> or a full URL starting with{' '}
                <span className="font-mono text-[11px] text-slate-600">https://</span> (opens in a new tab).
              </>
            }
          >
            <input
              id="nav-href"
              type="text"
              value={values.href}
              onChange={(event) => update('href', event.target.value)}
              placeholder="/jobs or https://example.com/careers"
              className="input font-mono text-[13px]"
              autoComplete="off"
              spellCheck={false}
              aria-required="true"
              aria-invalid={errors.href ? true : undefined}
              aria-describedby={describedBy('nav-href', errors.href, true)}
            />
          </Field>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <Switch
              checked={values.visible}
              onChange={(checked) => update('visible', checked)}
              label="Show in header"
              description="Turn off to keep the link configured without displaying it on the public site."
            />
          </div>
        </form>
      </div>
    </Modal>
  );
}
