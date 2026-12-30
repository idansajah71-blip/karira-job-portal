import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

/* -------------------------------------------------------------------------- */
/*  Field wrapper                                                             */
/* -------------------------------------------------------------------------- */

export interface FieldProps {
  label: ReactNode;
  htmlFor?: string;
  error?: string | null;
  hint?: ReactNode;
  optional?: boolean;
  required?: boolean;
  className?: string;
  children: ReactNode;
  labelExtra?: ReactNode;
}

export function Field({ label, htmlFor, error, hint, optional, required, className, children, labelExtra }: FieldProps) {
  const labelContent = (
    <>
      <span>{label}</span>
      {required ? (
        <span className="text-rose-500" aria-hidden="true">
          *
        </span>
      ) : null}
      {optional ? <span className="text-xs font-normal text-slate-400">Optional</span> : null}
    </>
  );

  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex items-baseline justify-between gap-2">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="field-label">
            {labelContent}
          </label>
        ) : (
          <span className="field-label">{labelContent}</span>
        )}
        {labelExtra ? <span className="mb-1.5 text-xs font-medium tabular-nums text-slate-400">{labelExtra}</span> : null}
      </div>
      {children}
      {hint ? (
        <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} className="field-error" role="alert">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

/** Build an aria-describedby value for inputs wrapped in <Field>. */
export function describedBy(id: string, error?: string | null, hint?: ReactNode): string | undefined {
  const ids: string[] = [];
  if (hint) ids.push(`${id}-hint`);
  if (error) ids.push(`${id}-error`);
  return ids.length ? ids.join(' ') : undefined;
}

export function ErrorSummary({ errors, title = 'Please fix the highlighted fields' }: { errors: Record<string, string>; title?: string }) {
  const messages = Object.values(errors).filter(Boolean);
  if (messages.length === 0) return null;
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4" role="alert">
      <p className="flex items-center gap-2 text-sm font-semibold text-rose-800">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        {title}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-rose-700">
        {messages.slice(0, 6).map((message) => (
          <li key={message}>{message}</li>
        ))}
        {messages.length > 6 ? <li>…and {messages.length - 6} more.</li> : null}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Switch                                                                    */
/* -------------------------------------------------------------------------- */

export interface SwitchProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function Switch({ id, checked, onChange, label, description, disabled, className }: SwitchProps) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'group flex items-start gap-3 rounded-xl text-left disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
    >
      <span
        className={cn(
          'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200',
          checked ? 'bg-brand' : 'bg-slate-300 group-hover:bg-slate-400',
        )}
        aria-hidden="true"
      >
        <span
          className={cn(
            'inline-block h-5 w-5 transform rounded-full bg-white shadow-[0_1px_3px_rgba(15,23,42,0.3)] transition-transform duration-200',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        {description ? <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{description}</span> : null}
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Segmented radio cards                                                     */
/* -------------------------------------------------------------------------- */

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: LucideIcon;
}

interface SegmentedControlProps<T extends string> {
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  columns?: 1 | 2 | 3;
}

export function SegmentedControl<T extends string>({
  name,
  value,
  onChange,
  options,
  ariaLabel,
  columns = 3,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'grid gap-2.5',
        columns === 3 ? 'sm:grid-cols-3' : columns === 2 ? 'sm:grid-cols-2' : 'grid-cols-1',
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <label
            key={option.value}
            className={cn(
              'relative flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-all has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand',
              active
                ? 'border-brand bg-brand-softer shadow-[inset_0_0_0_1px_var(--brand)]'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={active}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span
              className={cn(
                'mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors',
                active ? 'border-brand' : 'border-slate-300 bg-white',
              )}
              aria-hidden="true"
            >
              {active ? <span className="h-2 w-2 rounded-full bg-brand" /> : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn('flex items-center gap-1.5 text-sm font-semibold', active ? 'text-brand-strong' : 'text-slate-800')}>
                {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                {option.label}
              </span>
              {option.description ? (
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{option.description}</span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  List editor (responsibilities, requirements, benefits, options)           */
/* -------------------------------------------------------------------------- */

export interface ListEditorProps {
  id: string;
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  error?: string | null;
  hint?: ReactNode;
  optional?: boolean;
  required?: boolean;
  maxItems?: number;
}

export function ListEditor({
  id,
  label,
  items,
  onChange,
  placeholder,
  addLabel = 'Add item',
  error,
  hint,
  optional,
  required,
  maxItems = 25,
}: ListEditorProps) {
  const update = (index: number, value: string) => {
    const next = [...items];
    next[index] = value;
    onChange(next);
  };
  const remove = (index: number) => onChange(items.filter((_, i) => i !== index));
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <div className="flex items-baseline justify-between gap-2">
        <span id={`${id}-label`} className="field-label">
          <span>{label}</span>
          {required ? (
            <span className="text-rose-500" aria-hidden="true">
              *
            </span>
          ) : null}
          {optional ? <span className="text-xs font-normal text-slate-400">Optional</span> : null}
        </span>
        <span className="mb-1.5 text-xs font-medium tabular-nums text-slate-400">
          {items.length}/{maxItems}
        </span>
      </div>

      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <span className="hidden w-5 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-400 sm:block" aria-hidden="true">
              {index + 1}.
            </span>
            <input
              type="text"
              className="input input-sm min-w-0 flex-1"
              value={item}
              onChange={(event) => update(index, event.target.value)}
              placeholder={placeholder}
              aria-label={`${label} item ${index + 1}`}
              aria-invalid={error ? true : undefined}
            />
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm hidden sm:inline-flex"
              onClick={() => move(index, -1)}
              disabled={index === 0}
              aria-label={`Move item ${index + 1} up`}
            >
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm hidden sm:inline-flex"
              onClick={() => move(index, 1)}
              disabled={index === items.length - 1}
              aria-label={`Move item ${index + 1} down`}
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm text-slate-400 hover:text-rose-600"
              onClick={() => remove(index)}
              aria-label={`Remove item ${index + 1}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      {items.length < maxItems ? (
        <button
          type="button"
          className="btn btn-secondary btn-sm mt-2.5"
          onClick={() => onChange([...items, ''])}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {addLabel}
        </button>
      ) : (
        <p className="field-hint">You have reached the limit of {maxItems} items.</p>
      )}

      {hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="field-error" role="alert">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tag input (skills, tags)                                                  */
/* -------------------------------------------------------------------------- */

export interface TagInputProps {
  id: string;
  label: string;
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  error?: string | null;
  hint?: ReactNode;
  suggestions?: string[];
  optional?: boolean;
  maxTags?: number;
}

export function TagInput({
  id,
  label,
  value,
  onChange,
  placeholder = 'Type and press Enter',
  error,
  hint,
  suggestions = [],
  optional,
  maxTags = 20,
}: TagInputProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const addTags = (raw: string) => {
    const parts = raw
      .split(',')
      .map((part) => part.trim().replace(/\s+/g, ' '))
      .filter(Boolean);
    if (parts.length === 0) return;
    const next = [...value];
    for (const part of parts) {
      if (next.length >= maxTags) break;
      if (!next.some((tag) => tag.toLowerCase() === part.toLowerCase())) next.push(part.slice(0, 40));
    }
    onChange(next);
    setDraft('');
  };

  const removeTag = (index: number) => onChange(value.filter((_, i) => i !== index));
  const availableSuggestions = suggestions
    .filter((s) => !value.some((tag) => tag.toLowerCase() === s.toLowerCase()))
    .slice(0, 6);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={`${id}-input`} className="field-label">
          <span>{label}</span>
          {optional ? <span className="text-xs font-normal text-slate-400">Optional</span> : null}
        </label>
        <span className="mb-1.5 text-xs font-medium tabular-nums text-slate-400">
          {value.length}/{maxTags}
        </span>
      </div>

      <div
        className={cn(
          'flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-[var(--app-radius-control)] border bg-white px-2 py-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition focus-within:ring-4',
          error
            ? 'border-rose-500 focus-within:border-rose-500 focus-within:ring-rose-500/15'
            : 'border-[#d6dae6] focus-within:border-brand focus-within:ring-brand/15',
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag, index) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-2.5 pr-1 text-xs font-medium text-slate-700"
          >
            {tag}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                removeTag(index);
              }}
              className="grid h-5 w-5 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700"
              aria-label={`Remove ${tag}`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault();
              addTags(draft);
            } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
              removeTag(value.length - 1);
            }
          }}
          onBlur={() => {
            if (draft.trim()) addTags(draft);
          }}
          placeholder={value.length === 0 ? placeholder : 'Add another…'}
          className="min-w-[130px] flex-1 border-0 bg-transparent px-1.5 py-1 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus-visible:outline-none"
          aria-describedby={describedBy(`${id}-input`, error, hint)}
          aria-invalid={error ? true : undefined}
        />
      </div>

      {availableSuggestions.length > 0 && value.length < maxTags ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-400">Suggestions:</span>
          {availableSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addTags(suggestion)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-brand hover:bg-brand-softer hover:text-brand-strong"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}

      {hint ? (
        <p id={`${id}-input-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-input-error`} className="field-error" role="alert">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
