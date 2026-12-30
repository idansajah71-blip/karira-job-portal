import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Info,
  ListChecks,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { emptyFieldFormValues, fieldToFormValues } from '../../lib/forms';
import {
  hasErrors,
  validateCustomFieldForm,
  type CustomFieldFormValues,
} from '../../lib/validation';
import { FIELD_TYPES, type CustomField, type FieldType } from '../../types';
import { cn, slugify } from '../../lib/utils';
import { FIELD_TYPE_LABELS } from '../../components/public/ApplicationWizard';
import {
  describedBy,
  ErrorSummary,
  Field,
  ListEditor,
  Switch,
} from '../../components/ui/Form';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { AdminPageHeader, EmptyState } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

function keyFromLabel(label: string): string {
  const base = slugify(label).replace(/-/g, '_').slice(0, 36);
  if (!base) return '';
  return /^[a-z]/.test(base) ? base : `field_${base}`.replace(/^field_(\d)/, 'field_$1');
}

function typeBadge(type: FieldType): string {
  if (type === 'checkbox') return 'Checkbox';
  return FIELD_TYPE_LABELS[type] ?? type;
}

export function CustomFieldsPage() {
  useDocumentTitle('Application form · Employer studio');
  const toast = useToast();
  const customFields = useDB((s) => s.customFields);
  const applications = useDB((s) => s.applications);
  const moveCustomField = useDB((s) => s.moveCustomField);
  const setCustomFieldActive = useDB((s) => s.setCustomFieldActive);
  const deleteCustomField = useDB((s) => s.deleteCustomField);
  const resetCustomFields = useDB((s) => s.resetCustomFields);

  const [formState, setFormState] = useState<{ field: CustomField | null } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomField | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const fields = useMemo(() => [...customFields].sort((a, b) => a.order - b.order), [customFields]);
  const activeFields = fields.filter((f) => f.active);
  const activeKeys = new Set(activeFields.map((f) => f.key));
  const willAddName = !activeFields.some((f) => f.key === 'full_name' || f.key === 'name' || f.key.includes('name'));
  const willAddEmail = !activeFields.some((f) => f.key === 'email' || f.type === 'email');

  const toggleActive = (field: CustomField, active: boolean) => {
    setCustomFieldActive(field.id, active);
    if (active) toast.success('Field shown on the form', `“${field.label}” will now be asked when candidates apply.`);
    else toast.info('Field hidden from the form', `“${field.label}” stays in your list and can be turned back on anytime.`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const label = deleteTarget.label;
    deleteCustomField(deleteTarget.id);
    setDeleteTarget(null);
    toast.success('Field deleted', `“${label}” was removed from the application form.`);
  };

  const confirmReset = () => {
    resetCustomFields();
    setResetOpen(false);
    toast.success('Default fields restored', 'The application form is back to Karira’s recommended questions.');
  };

  return (
    <>
      <AdminPageHeader
        title="Application form"
        description="Choose the questions candidates answer when they apply. Toggle fields on or off, reorder them, or add your own."
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset defaults
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setFormState({ field: null })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add field
            </button>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-[var(--app-radius-card)] border border-brand/20 bg-brand-softer p-4 sm:flex-row sm:items-start sm:p-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-brand-strong shadow-sm">
          <Info className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 text-sm leading-relaxed text-slate-700">
          <p className="font-semibold text-slate-950">How the apply form is built</p>
          <p className="mt-0.5">
            Active fields appear in the order below when a candidate clicks <span className="font-medium text-slate-900">Apply</span>.
            {activeFields.length === 0 ? (
              <> No fields are active, so the form currently falls back to name, email, and phone.</>
            ) : (
              <>
                {' '}
                You have {activeFields.length} active {activeFields.length === 1 ? 'field' : 'fields'}.
                {willAddName ? ' A built-in “Full name” question is added automatically.' : ''}
                {willAddEmail ? ' A built-in “Email address” question is added automatically.' : ''}
              </>
            )}{' '}
            Answers are saved with each application by field key, so renaming a label won’t lose data.
          </p>
        </div>
      </div>

      {fields.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No application fields yet"
          description="Add questions like portfolio links or work authorization, or restore the recommended defaults to get started quickly."
          action={
            <>
              <button type="button" className="btn btn-primary" onClick={() => setFormState({ field: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add your first field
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
              <span className="font-semibold text-slate-900">{fields.length}</span> {fields.length === 1 ? 'field' : 'fields'} ·{' '}
              <span className="font-semibold text-slate-900">{activeFields.length}</span> active
            </p>
            <p className="text-xs text-slate-500">Used by {applications.length} saved {applications.length === 1 ? 'application' : 'applications'}</p>
          </div>

          <ol className="divide-y divide-slate-100">
            {fields.map((field, index) => {
              const savedAnswers = applications.filter((app) => field.key in app.answers).length;
              return (
                <li key={field.id} className={cn('p-4 transition-colors sm:px-5', !field.active && 'bg-slate-50/60')}>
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
                          <p className={cn('font-semibold', field.active ? 'text-slate-950' : 'text-slate-500')}>{field.label}</p>
                          {field.required ? (
                            <span className="badge badge-brand">Required</span>
                          ) : (
                            <span className="badge badge-neutral">Optional</span>
                          )}
                          {!field.active ? <span className="badge badge-warning">Hidden</span> : null}
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-mono text-[11px] text-slate-600">{field.key}</span>
                          <span aria-hidden="true">·</span>
                          <span>{typeBadge(field.type)}</span>
                          {field.type === 'select' ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{field.options.length} options</span>
                            </>
                          ) : null}
                          {savedAnswers > 0 ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{savedAnswers} saved {savedAnswers === 1 ? 'answer' : 'answers'}</span>
                            </>
                          ) : null}
                        </p>
                        {field.helpText ? <p className="mt-1 line-clamp-1 text-xs text-slate-400">{field.helpText}</p> : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pl-11 lg:shrink-0 lg:pl-0">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={field.active}
                        onClick={() => toggleActive(field, !field.active)}
                        className="mr-1 inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                        aria-label={`${field.active ? 'Hide' : 'Show'} ${field.label} on the application form`}
                      >
                        <span
                          className={cn(
                            'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
                            field.active ? 'bg-brand' : 'bg-slate-300',
                          )}
                          aria-hidden="true"
                        >
                          <span
                            className={cn(
                              'inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform',
                              field.active ? 'translate-x-[18px]' : 'translate-x-0.5',
                            )}
                          />
                        </span>
                        <span className="hidden sm:inline">{field.active ? 'Active' : 'Hidden'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => moveCustomField(field.id, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${field.label} up`}
                      >
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => moveCustomField(field.id, 1)}
                        disabled={index === fields.length - 1}
                        aria-label={`Move ${field.label} down`}
                      >
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setFormState({ field })}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm text-slate-400 hover:text-rose-600"
                        onClick={() => setDeleteTarget(field)}
                        aria-label={`Delete ${field.label}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-xs leading-relaxed text-slate-500 sm:px-5">
            {activeKeys.size === 0
              ? 'Fallback in use: candidates will be asked for their full name, email address, and phone number.'
              : `Active order: ${activeFields.map((f) => f.label).join(' → ')}${
                  willAddName ? ' → Full name (built-in)' : ''
                }${willAddEmail ? ' → Email address (built-in)' : ''}.`}
          </div>
        </div>
      )}

      {formState ? (
        <FieldFormModal
          key={formState.field?.id ?? 'new'}
          field={formState.field}
          onClose={() => setFormState(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete “${deleteTarget.label}”?` : 'Delete field?'}
        description={
          <p>
            The field will no longer be asked on new applications. Answers already saved on existing applications stay in your
            records, but will show the raw key “{deleteTarget?.key}” instead of a label. This cannot be undone.
          </p>
        }
        confirmLabel="Delete field"
        cancelLabel="Keep field"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={resetOpen}
        tone="primary"
        title="Reset application form to defaults?"
        description={
          <p>
            This replaces all {fields.length} custom {fields.length === 1 ? 'field' : 'fields'} with Karira’s 10 recommended
            questions. Existing applications are kept, but answers to fields you added yourself will only be identifiable by their
            key.
          </p>
        }
        confirmLabel="Reset to defaults"
        cancelLabel="Keep my fields"
        onCancel={() => setResetOpen(false)}
        onConfirm={confirmReset}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Field create / edit modal                                                 */
/* -------------------------------------------------------------------------- */

function FieldFormModal({ field, onClose }: { field: CustomField | null; onClose: () => void }) {
  const toast = useToast();
  const customFields = useDB((s) => s.customFields);
  const addCustomField = useDB((s) => s.addCustomField);
  const updateCustomField = useDB((s) => s.updateCustomField);

  const [values, setValues] = useState<CustomFieldFormValues>(() =>
    field ? fieldToFormValues(field) : emptyFieldFormValues(),
  );
  const [keyTouched, setKeyTouched] = useState(Boolean(field));
  const [attempted, setAttempted] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const errors = useMemo<Record<string, string>>(
    () => (attempted ? validateCustomFieldForm(values, { fields: customFields, ignoreId: field?.id }) : {}),
    [attempted, values, customFields, field?.id],
  );

  function update<K extends keyof CustomFieldFormValues>(key: K, value: CustomFieldFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    const nextErrors = validateCustomFieldForm(values, { fields: customFields, ignoreId: field?.id });
    if (hasErrors(nextErrors)) {
      const count = Object.keys(nextErrors).length;
      toast.error('Please fix the highlighted fields', `${count} field${count === 1 ? ' needs' : 's need'} attention before saving.`);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (field) {
      updateCustomField(field.id, values);
      toast.success('Field updated', `“${values.label.trim()}” was saved. Existing answers stay linked by its key.`);
    } else {
      addCustomField(values);
      toast.success('Field added', `“${values.label.trim()}” was added to the end of the application form.`);
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={field ? `Edit “${field.label}”` : 'Add a custom field'}
      description={
        field
          ? 'Update how this question appears when candidates apply.'
          : 'Ask candidates for extra information — like a portfolio, start date, or work authorization.'
      }
      footer={
        <>
          <button type="button" className="btn btn-secondary sm:min-w-[96px]" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="field-form" className="btn btn-primary sm:min-w-[140px]">
            {field ? 'Save changes' : 'Add field'}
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

        <form id="field-form" onSubmit={submit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Question label" htmlFor="field-label" required error={errors.label}>
              <input
                id="field-label"
                type="text"
                value={values.label}
                onChange={(event) => {
                  const label = event.target.value;
                  setValues((prev) => ({ ...prev, label, key: keyTouched ? prev.key : keyFromLabel(label) }));
                }}
                placeholder="e.g. Portfolio URL"
                className="input"
                autoComplete="off"
                aria-required="true"
                aria-invalid={errors.label ? true : undefined}
                aria-describedby={describedBy('field-label', errors.label)}
              />
            </Field>
            <Field
              label="Field key"
              htmlFor="field-key"
              required
              error={errors.key}
              hint="Stored with each application. Lowercase letters, numbers, and underscores."
            >
              <input
                id="field-key"
                type="text"
                value={values.key}
                onChange={(event) => {
                  setKeyTouched(true);
                  update('key', event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'));
                }}
                placeholder="portfolio_url"
                className="input font-mono text-[13px]"
                autoComplete="off"
                spellCheck={false}
                aria-required="true"
                aria-invalid={errors.key ? true : undefined}
                aria-describedby={describedBy('field-key', errors.key, true)}
              />
            </Field>
          </div>

          <Field label="Answer type" htmlFor="field-type" required error={errors.type}>
            <select
              id="field-type"
              value={values.type}
              onChange={(event) => update('type', event.target.value as FieldType)}
              className="select"
              aria-required="true"
              aria-invalid={errors.type ? true : undefined}
            >
              {FIELD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {FIELD_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>

          {values.type === 'select' ? (
            <ListEditor
              id="field-options"
              label="Dropdown options"
              required
              items={values.options}
              onChange={(items) => update('options', items)}
              placeholder="e.g. Yes"
              addLabel="Add option"
              error={errors.options}
              hint="Candidates pick exactly one of these options. Options must be unique."
            />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Placeholder" htmlFor="field-placeholder" optional error={errors.placeholder}>
              <input
                id="field-placeholder"
                type="text"
                value={values.placeholder}
                onChange={(event) => update('placeholder', event.target.value)}
                placeholder="e.g. https://portfolio.example.com"
                className="input"
                autoComplete="off"
                aria-invalid={errors.placeholder ? true : undefined}
              />
            </Field>
            <Field label="Help text" htmlFor="field-help" optional error={errors.helpText}>
              <input
                id="field-help"
                type="text"
                value={values.helpText}
                onChange={(event) => update('helpText', event.target.value)}
                placeholder="Short hint shown under the question"
                className="input"
                autoComplete="off"
                aria-invalid={errors.helpText ? true : undefined}
              />
            </Field>
          </div>

          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <Switch
              checked={values.required}
              onChange={(checked) => update('required', checked)}
              label="Required"
              description="Candidates must answer before submitting."
            />
            <Switch
              checked={values.active}
              onChange={(checked) => update('active', checked)}
              label="Show on application form"
              description="Turn off to keep the field without asking it."
            />
          </div>
        </form>
      </div>
    </Modal>
  );
}
