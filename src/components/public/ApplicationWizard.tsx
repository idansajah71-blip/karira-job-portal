import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  MapPin,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import type { CustomField, FieldType, Job } from '../../types';
import { useDB } from '../../lib/store';
import { validateAnswer } from '../../lib/validation';
import { formatDateTime } from '../../lib/utils';
import { Modal } from '../ui/Modal';
import { Field, describedBy } from '../ui/Form';
import { useToast } from '../ui/Toast';

const BUILTIN_NAME: CustomField = {
  id: 'builtin_full_name',
  key: 'full_name',
  label: 'Full name',
  type: 'text',
  required: true,
  options: [],
  placeholder: 'e.g. Nadia Putri',
  helpText: '',
  active: true,
  order: -2,
};

const BUILTIN_EMAIL: CustomField = {
  id: 'builtin_email',
  key: 'email',
  label: 'Email address',
  type: 'email',
  required: true,
  options: [],
  placeholder: 'you@example.com',
  helpText: 'Used to contact you about this application.',
  active: true,
  order: 99,
};

const BUILTIN_PHONE: CustomField = {
  id: 'builtin_phone',
  key: 'phone',
  label: 'Phone number',
  type: 'phone',
  required: true,
  options: [],
  placeholder: '+62 812 3456 7890',
  helpText: '',
  active: true,
  order: 100,
};

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: 'Short text',
  textarea: 'Long text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  url: 'URL',
  select: 'Dropdown',
  checkbox: 'Checkbox',
  date: 'Date',
};

const FULL_WIDTH_TYPES: FieldType[] = ['textarea', 'select', 'checkbox'];

function buildFormFields(active: CustomField[]): { fields: CustomField[]; usingFallback: boolean } {
  if (active.length === 0) {
    return { fields: [{ ...BUILTIN_NAME }, { ...BUILTIN_EMAIL }, { ...BUILTIN_PHONE }], usingFallback: true };
  }
  const fields = active.map((f) => ({ ...f }));
  if (!fields.some((f) => f.key === 'full_name' || f.key === 'name' || f.key.includes('name'))) {
    fields.unshift({ ...BUILTIN_NAME });
  }
  if (!fields.some((f) => f.key === 'email' || f.type === 'email')) {
    fields.push({ ...BUILTIN_EMAIL });
  }
  return { fields, usingFallback: false };
}

function answerText(field: CustomField, value: string | boolean | undefined): string {
  if (field.type === 'checkbox') return value === true ? 'Yes' : 'No';
  if (typeof value === 'string' && value.trim()) return value.trim();
  return 'Not provided';
}

export interface ApplicationWizardProps {
  job: Job;
  companyName: string;
  open: boolean;
  onClose: () => void;
}

type Step = 'form' | 'review' | 'done';

export function ApplicationWizard({ job, companyName, open, onClose }: ApplicationWizardProps) {
  const customFields = useDB((s) => s.customFields);
  const submitApplication = useDB((s) => s.submitApplication);
  const toast = useToast();

  const [step, setStep] = useState<Step>('form');
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resumeName, setResumeName] = useState('');
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const bodyTopRef = useRef<HTMLDivElement>(null);

  const { fields, usingFallback } = useMemo(() => {
    const active = customFields.filter((f) => f.active).sort((a, b) => a.order - b.order);
    return buildFormFields(active);
  }, [customFields]);

  // Reset the wizard whenever it is opened for a job.
  useEffect(() => {
    if (!open) return;
    setStep('form');
    setAnswers({});
    setErrors({});
    setResumeName('');
    setResumeError(null);
    setSubmittedAt(null);
    setApplicationId(null);
  }, [open, job.id]);

  // Scroll the dialog body back to the top between steps.
  useEffect(() => {
    const scroller = bodyTopRef.current?.closest('[role="dialog"]')?.querySelector<HTMLElement>('.overflow-y-auto');
    scroller?.scrollTo({ top: 0 });
  }, [step]);

  const setAnswer = (key: string, value: string | boolean) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleResume = (file: File | null) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      setResumeError('Please choose a PDF, DOC, or DOCX file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResumeError('That file is larger than 5 MB. Choose a smaller file.');
      return;
    }
    setResumeError(null);
    setResumeName(file.name);
  };

  const validateAll = (): Record<string, string> => {
    const next: Record<string, string> = {};
    for (const field of fields) {
      const error = validateAnswer(field, answers[field.key]);
      if (error) next[field.key] = error;
    }
    return next;
  };

  const goToReview = () => {
    const next = validateAll();
    setErrors(next);
    const count = Object.keys(next).length;
    if (count > 0) {
      toast.error('Please fix the highlighted fields', `${count} ${count === 1 ? 'field needs' : 'fields need'} your attention before reviewing.`);
      window.requestAnimationFrame(() => {
        const dialog = bodyTopRef.current?.closest('[role="dialog"]');
        const invalid = dialog?.querySelector<HTMLElement>('[aria-invalid="true"]');
        invalid?.focus({ preventScroll: false });
      });
      return;
    }
    setStep('review');
  };

  const submit = () => {
    // Re-validate in case fields changed while reviewing.
    const next = validateAll();
    if (Object.keys(next).length > 0) {
      setErrors(next);
      setStep('form');
      toast.error('Some details need attention', 'Please review the highlighted fields and try again.');
      return;
    }
    const nameField = fields.find((f) => f.key === 'full_name' || f.key === 'name') ?? fields.find((f) => f.key.includes('name'));
    const emailField = fields.find((f) => f.key === 'email') ?? fields.find((f) => f.type === 'email');
    const phoneField = fields.find((f) => f.key === 'phone' || f.key.includes('phone')) ?? fields.find((f) => f.type === 'phone');
    const str = (field?: CustomField) => {
      if (!field) return '';
      const value = answers[field.key];
      return typeof value === 'string' ? value.trim() : '';
    };
    const pickedAnswers: Record<string, string | boolean> = {};
    for (const field of fields) {
      const value = answers[field.key];
      pickedAnswers[field.key] = typeof value === 'boolean' ? value : (value ?? '').toString().trim();
    }
    const created = submitApplication({
      jobId: job.id,
      jobTitle: job.title,
      companyId: job.companyId,
      companyName,
      applicantName: str(nameField) || 'Applicant',
      applicantEmail: str(emailField) || 'not-provided@example.com',
      applicantPhone: str(phoneField),
      resumeName,
      answers: pickedAnswers,
    });
    setApplicationId(created.id);
    setSubmittedAt(created.submittedAt);
    setStep('done');
    toast.success('Application submitted', `${job.title} at ${companyName}`);
  };

  const title =
    step === 'done' ? 'Application received' : step === 'review' ? 'Review your application' : `Apply for ${job.title}`;

  const description =
    step === 'done' ? (
      <span>
        {job.title} · {companyName}
      </span>
    ) : (
      <span>
        {companyName} · Step {step === 'form' ? 1 : 2} of 2 — {step === 'form' ? 'your details' : 'review & submit'}
      </span>
    );

  const footer =
    step === 'form' ? (
      <>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" form="application-wizard-form" className="btn btn-primary">
          Review application
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </>
    ) : step === 'review' ? (
      <>
        <button type="button" className="btn btn-secondary" onClick={() => setStep('form')}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Edit details
        </button>
        <button type="button" className="btn btn-primary" onClick={submit}>
          <Send className="h-4 w-4" aria-hidden="true" />
          Submit application
        </button>
      </>
    ) : undefined;

  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="lg" footer={footer}>
      <div ref={bodyTopRef} />
      <div className="mb-5 flex items-center gap-2" aria-hidden="true">
        {(['form', 'review', 'done'] as Step[]).map((s, index) => {
          const order = { form: 0, review: 1, done: 2 }[s];
          const currentIndex = { form: 0, review: 1, done: 2 }[step];
          const complete = order < currentIndex || step === 'done';
          const current = order === currentIndex && step !== 'done';
          return (
            <div key={s} className="flex flex-1 items-center gap-2">
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  complete
                    ? 'bg-emerald-500 text-white'
                    : current
                      ? 'bg-brand text-brand-contrast'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {complete ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : index + 1}
              </span>
              <span className={`hidden text-xs font-semibold sm:inline ${current ? 'text-slate-900' : 'text-slate-500'}`}>
                {s === 'form' ? 'Your details' : s === 'review' ? 'Review' : 'Submitted'}
              </span>
              {index < 2 ? <span className={`h-px flex-1 ${complete ? 'bg-emerald-300' : 'bg-slate-200'}`} /> : null}
            </div>
          );
        })}
      </div>

      {step === 'form' ? (
        <form
          id="application-wizard-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            goToReview();
          }}
        >
          {usingFallback ? (
            <div className="mb-5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-[13px] leading-relaxed text-sky-900">
              This employer uses the standard application form. It only takes a minute.
            </div>
          ) : null}

          <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
            {fields.map((field) => {
              const id = `apply-${field.id}`;
              const value = answers[field.key];
              const error = errors[field.key];
              const hint = field.helpText || undefined;
              const fullWidth = FULL_WIDTH_TYPES.includes(field.type);
              const ariaProps = {
                'aria-invalid': error ? (true as const) : undefined,
                'aria-describedby': describedBy(id, error, hint),
              };

              if (field.type === 'checkbox') {
                return (
                  <Field
                    key={field.id}
                    label={field.label}
                    error={error}
                    hint={hint}
                    required={field.required}
                    className="sm:col-span-2"
                  >
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-sm leading-relaxed text-slate-700 transition-colors hover:border-slate-300">
                      <input
                        id={id}
                        type="checkbox"
                        className="checkbox mt-0.5"
                        checked={value === true}
                        onChange={(event) => setAnswer(field.key, event.target.checked)}
                        {...ariaProps}
                      />
                      <span>{field.placeholder || 'Yes, I confirm.'}</span>
                    </label>
                  </Field>
                );
              }

              return (
                <Field
                  key={field.id}
                  label={field.label}
                  htmlFor={id}
                  error={error}
                  hint={hint}
                  required={field.required}
                  className={fullWidth ? 'sm:col-span-2' : undefined}
                >
                  {field.type === 'textarea' ? (
                    <textarea
                      id={id}
                      className="textarea"
                      rows={4}
                      placeholder={field.placeholder}
                      value={typeof value === 'string' ? value : ''}
                      onChange={(event) => setAnswer(field.key, event.target.value)}
                      {...ariaProps}
                    />
                  ) : field.type === 'select' ? (
                    <select
                      id={id}
                      className="select"
                      value={typeof value === 'string' ? value : ''}
                      onChange={(event) => setAnswer(field.key, event.target.value)}
                      {...ariaProps}
                    >
                      <option value="">{field.placeholder || 'Select an option'}</option>
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={id}
                      type={
                        field.type === 'email'
                          ? 'email'
                          : field.type === 'date'
                            ? 'date'
                            : field.type === 'number'
                              ? 'number'
                              : field.type === 'url'
                                ? 'url'
                                : field.type === 'phone'
                                  ? 'tel'
                                  : 'text'
                      }
                      inputMode={field.type === 'number' ? 'numeric' : field.type === 'phone' ? 'tel' : undefined}
                      className="input"
                      placeholder={field.placeholder}
                      value={typeof value === 'string' ? value : ''}
                      onChange={(event) => setAnswer(field.key, event.target.value)}
                      {...ariaProps}
                    />
                  )}
                </Field>
              );
            })}

            <Field
              label="Resume"
              htmlFor="apply-resume"
              optional
              error={resumeError}
              hint="PDF, DOC, or DOCX up to 5 MB. The file never leaves your device — only the file name is saved."
              className="sm:col-span-2"
            >
              {resumeName ? (
                <div className="flex items-center justify-between gap-3 rounded-[var(--app-radius-control)] border border-slate-200 bg-slate-50 px-3.5 py-2">
                  <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-800">
                    <FileText className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span className="truncate">{resumeName}</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm shrink-0"
                    onClick={() => setResumeName('')}
                    aria-label="Remove attached resume"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="apply-resume"
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-[var(--app-radius-control)] border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:border-brand hover:bg-brand-softer hover:text-brand-strong has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
                >
                  <Paperclip className="h-4 w-4" aria-hidden="true" />
                  Choose a file
                  <input
                    id="apply-resume"
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    aria-describedby={describedBy('apply-resume', resumeError, 'PDF, DOC, or DOCX up to 5 MB.')}
                    onChange={(event) => {
                      handleResume(event.target.files?.[0] ?? null);
                      event.target.value = '';
                    }}
                  />
                </label>
              )}
            </Field>
          </div>
        </form>
      ) : null}

      {step === 'review' ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Applying for</p>
            <p className="mt-1.5 font-display text-lg font-bold leading-snug text-slate-950">{job.title}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {companyName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {job.location} · {job.workMode}
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">Your details</h3>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="text-sm font-semibold text-brand hover:text-brand-strong hover:underline underline-offset-4"
              >
                Edit details
              </button>
            </div>
            <dl className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 sm:px-5">
              {fields.map((field) => (
                <div key={field.id} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <dt className="text-sm text-slate-500">{field.label}</dt>
                  <dd className="break-words text-sm font-medium text-slate-900 sm:max-w-[60%] sm:text-right">
                    {answerText(field, answers[field.key])}
                  </dd>
                </div>
              ))}
              {resumeName ? (
                <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <dt className="text-sm text-slate-500">Resume</dt>
                  <dd className="break-words text-sm font-medium text-slate-900 sm:max-w-[60%] sm:text-right">{resumeName}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          <p className="rounded-xl bg-slate-50 px-4 py-3 text-[13px] leading-relaxed text-slate-600">
            By submitting, you confirm these details are accurate. This is a demo application — it is saved only in your
            browser and is visible in the employer dashboard on this device.
          </p>
        </div>
      ) : null}

      {step === 'done' ? (
        <div className="py-4 text-center sm:py-6">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-xl font-bold text-slate-950">Your application is in!</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            Thanks for applying to <span className="font-semibold text-slate-900">{job.title}</span> at{' '}
            <span className="font-semibold text-slate-900">{companyName}</span>. The hiring team can now review your
            details in their dashboard.
          </p>
          <div className="mx-auto mt-5 max-w-sm rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left text-[13px]">
            <div className="flex items-center justify-between gap-3 py-0.5">
              <span className="text-slate-500">Reference</span>
              <span className="font-mono font-semibold text-slate-800">
                {applicationId ? applicationId.slice(-8).toUpperCase() : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-0.5">
              <span className="text-slate-500">Submitted</span>
              <span className="font-medium text-slate-800">{submittedAt ? formatDateTime(submittedAt) : '—'}</span>
            </div>
          </div>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link to="/jobs" className="btn btn-primary" onClick={onClose}>
              Browse more jobs
            </Link>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
