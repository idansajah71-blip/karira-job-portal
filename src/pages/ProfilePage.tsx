import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  KeyRound,
  Pencil,
  Plus,
  Save,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useDB } from '../lib/store';
import { ROLE_LABELS, hashNewPassword, useCurrentUser, verifyPassword } from '../lib/auth';
import { useDocumentTitle } from '../lib/hooks';
import { BANNER_TEMPLATES, bannerTemplateCss, cn, formatDate, isHttpUrl, isImageUrl } from '../lib/utils';
import { Field, TagInput, describedBy } from '../components/ui/Form';
import { ImagePicker } from '../components/ui/ImageField';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import type { PortfolioItem } from '../types';

export function ProfilePage() {
  useDocumentTitle('My profile');
  const me = useCurrentUser();
  const toast = useToast();

  const [deleteTarget, setDeleteTarget] = useState<PortfolioItem | null>(null);
  const [itemModal, setItemModal] = useState<{ item: PortfolioItem | null } | null>(null);

  if (!me) return null; // RequireAuth redirects before this renders.

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const title = deleteTarget.title;
    useDB.getState().deletePortfolioItem(me.id, deleteTarget.id);
    setDeleteTarget(null);
    toast.success('Project removed', `“${title}” is no longer in your portfolio.`);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Your account</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[1.75rem]">My profile</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
            Keep your details current and showcase your best work — candidates with a complete profile stand out to
            recruiters.
          </p>
        </div>
        <Link to={`/u/${me.id}`} className="btn btn-secondary shrink-0">
          <Eye className="h-4 w-4" aria-hidden="true" />
          View public profile
        </Link>
      </div>

      {/* ------------------------------ Identity ----------------------------- */}
      <div className="card mb-6 overflow-hidden">
        <div className="flex flex-col gap-5 border-b border-slate-100 bg-slate-50/60 p-5 sm:flex-row sm:items-start sm:p-6">
          <ImagePicker
            id="profile-avatar"
            value={me.profile.avatarUrl}
            onChange={(value) => useDB.getState().updateUser(me.id, { profile: { avatarUrl: value } })}
            previewClassName="h-20 w-20 rounded-full"
            uploadLabel="Change photo"
            hint="PNG, JPG, WEBP, or SVG · resized automatically"
            className="w-full shrink-0 sm:w-72"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="min-w-0 break-words text-xl font-bold text-slate-950">{me.name}</h2>
              <span className="badge badge-brand">{ROLE_LABELS[me.role]}</span>
            </div>
            <p className="mt-1 break-words text-sm text-slate-500">{me.email}</p>
            <p className="mt-0.5 text-xs text-slate-400">Member since {formatDate(me.createdAt)}</p>
            {me.profile.headline ? (
              <p className="mt-2 break-words text-sm font-medium text-slate-700">{me.profile.headline}</p>
            ) : null}
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <AboutForm />
        </div>
      </div>

      {/* ------------------------------ Banner ----------------------------- */}
      <div className="card mb-6 p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500">
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-bold text-slate-950">Profile banner</h2>
            <p className="text-xs leading-relaxed text-slate-500">
              Cover at the top of your public profile — pick a color template or upload your own photo.
            </p>
          </div>
        </div>

        {/* Preview */}
        <div
          className="relative mb-4 h-24 w-full overflow-hidden rounded-xl ring-1 ring-slate-200 sm:h-32"
          style={{ background: bannerTemplateCss(me.profile.bannerTemplate) }}
          aria-hidden="true"
        >
          {me.profile.bannerUrl ? (
            <img src={me.profile.bannerUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : null}
        </div>

        {/* Color templates */}
        <p className="text-[13px] font-semibold text-slate-800">Color template</p>
        <p className="mb-2.5 text-xs text-slate-500">Used automatically when you haven’t uploaded a banner photo.</p>
        <div className="flex flex-wrap gap-2">
          {BANNER_TEMPLATES.map((template) => {
            const active = (me.profile.bannerTemplate ?? 'brand') === template.id;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => useDB.getState().updateUser(me.id, { profile: { bannerTemplate: template.id } })}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold text-white transition-transform hover:scale-105',
                  active ? 'border-slate-900 ring-2 ring-slate-900/15' : 'border-white shadow-[0_0_0_1px_rgba(15,23,42,0.15)]',
                )}
                style={{ background: template.css }}
                aria-pressed={active}
              >
                {active ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                {template.label}
              </button>
            );
          })}
        </div>

        {/* Custom photo */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <BannerPhotoField userId={me.id} value={me.profile.bannerUrl ?? ''} />
        </div>
      </div>

      {/* ------------------------------ Password ---------------------------- */}
      <div className="card mb-6 p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-500">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-bold text-slate-950">Change password</h2>
            <p className="text-xs text-slate-500">Confirm your current password before setting a new one.</p>
          </div>
        </div>
        <PasswordForm />
      </div>

      {/* ----------------------------- Portfolio ---------------------------- */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-950">Portfolio</h2>
            <p className="text-xs text-slate-500">
              {me.portfolio.length} {me.portfolio.length === 1 ? 'project' : 'projects'} shown on your public profile.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setItemModal({ item: null })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add project
          </button>
        </div>

        {me.portfolio.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <UserRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 font-semibold text-slate-900">No projects yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
              Add case studies, side projects, or writing samples so recruiters can see what you can do.
            </p>
            <button type="button" className="btn btn-primary mt-4" onClick={() => setItemModal({ item: null })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add your first project
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {me.portfolio.map((item) => (
              <li key={item.id} className="flex gap-4 p-4 sm:px-5">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-xl border border-slate-100 object-cover"
                  />
                ) : (
                  <span
                    className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400"
                    aria-hidden="true"
                  >
                    Work
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-slate-950">{item.title}</p>
                    {item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        Open <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                  {item.description ? (
                    <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-slate-500">{item.description}</p>
                  ) : null}
                  {item.tags.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span key={tag} className="badge badge-neutral">
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-start gap-1.5">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setItemModal({ item })}
                    aria-label={`Edit ${item.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm text-slate-400 hover:text-rose-600"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {itemModal ? (
        <PortfolioItemModal
          key={itemModal.item?.id ?? 'new'}
          userId={me.id}
          item={itemModal.item}
          onClose={() => setItemModal(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Remove “${deleteTarget.title}”?` : 'Remove project?'}
        description={<p>The project will disappear from your public portfolio. This cannot be undone.</p>}
        confirmLabel="Remove project"
        cancelLabel="Keep project"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  About form                                                                */
/* -------------------------------------------------------------------------- */

interface AboutValues {
  name: string;
  headline: string;
  bio: string;
  location: string;
  phone: string;
  website: string;
  skills: string[];
}

function AboutForm() {
  const me = useCurrentUser();
  const toast = useToast();
  const [values, setValues] = useState<AboutValues>(() => ({
    name: me?.name ?? '',
    headline: me?.profile.headline ?? '',
    bio: me?.profile.bio ?? '',
    location: me?.profile.location ?? '',
    phone: me?.profile.phone ?? '',
    website: me?.profile.website ?? '',
    skills: me ? [...me.profile.skills] : [],
  }));
  const [attempted, setAttempted] = useState(false);

  const errors: Record<string, string> = useMemo(() => {
    if (!attempted) return {};
    const e: Record<string, string> = {};
    if (values.name.trim().length < 2) e.name = 'Enter your full name.';
    if (values.website.trim() && !isHttpUrl(values.website.trim())) {
      e.website = 'Use a full https:// URL (or leave it blank).';
    }
    if (values.bio.length > 600) e.bio = 'Keep your bio under 600 characters.';
    return e;
  }, [attempted, values]);

  if (!me) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (values.name.trim().length < 2) return;
    if (values.website.trim() && !isHttpUrl(values.website.trim())) return;
    if (values.bio.length > 600) return;
    const result = useDB.getState().updateUser(me.id, {
      name: values.name,
      profile: {
        headline: values.headline.trim(),
        bio: values.bio.trim(),
        location: values.location.trim(),
        phone: values.phone.trim(),
        website: values.website.trim(),
        skills: values.skills,
      },
    });
    if (!result) {
      toast.error('Profile not saved', 'Something went wrong while updating your details.');
      return;
    }
    toast.success('Profile saved', 'Your details are up to date.');
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="profile-name" required error={errors.name}>
          <input
            id="profile-name"
            type="text"
            value={values.name}
            onChange={(event) => setValues((prev) => ({ ...prev, name: event.target.value }))}
            className="input"
            autoComplete="name"
            required
            aria-required="true"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy('profile-name', errors.name)}
          />
        </Field>
        <Field label="Headline" htmlFor="profile-headline" optional hint="Shown under your name — e.g. “Frontend Engineer”.">
          <input
            id="profile-headline"
            type="text"
            value={values.headline}
            onChange={(event) => setValues((prev) => ({ ...prev, headline: event.target.value }))}
            className="input"
            placeholder="Frontend Engineer"
            autoComplete="off"
            aria-describedby={describedBy('profile-headline')}
          />
        </Field>
      </div>

      <Field label="Bio" htmlFor="profile-bio" optional error={errors.bio}>
        <textarea
          id="profile-bio"
          value={values.bio}
          onChange={(event) => setValues((prev) => ({ ...prev, bio: event.target.value }))}
          rows={4}
          placeholder="A short paragraph about your experience, interests, and what you’re looking for."
          className="textarea"
          aria-invalid={errors.bio ? true : undefined}
          aria-describedby={describedBy('profile-bio', errors.bio)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Location" htmlFor="profile-location" optional>
          <input
            id="profile-location"
            type="text"
            value={values.location}
            onChange={(event) => setValues((prev) => ({ ...prev, location: event.target.value }))}
            className="input"
            placeholder="Bandung, Indonesia"
            autoComplete="address-level2"
            aria-describedby={describedBy('profile-location')}
          />
        </Field>
        <Field label="Phone" htmlFor="profile-phone" optional>
          <input
            id="profile-phone"
            type="tel"
            value={values.phone}
            onChange={(event) => setValues((prev) => ({ ...prev, phone: event.target.value }))}
            className="input"
            placeholder="+62 812 3456 7890"
            autoComplete="tel"
            aria-describedby={describedBy('profile-phone')}
          />
        </Field>
      </div>

      <Field label="Website" htmlFor="profile-website" optional error={errors.website}>
        <input
          id="profile-website"
          type="url"
          value={values.website}
          onChange={(event) => setValues((prev) => ({ ...prev, website: event.target.value }))}
          className="input"
          placeholder="https://yoursite.com"
          autoComplete="url"
          aria-invalid={errors.website ? true : undefined}
          aria-describedby={describedBy('profile-website', errors.website)}
        />
      </Field>

      <TagInput
        id="profile-skills"
        label="Skills"
        value={values.skills}
        onChange={(skills) => setValues((prev) => ({ ...prev, skills }))}
        placeholder="Type a skill and press Enter"
        optional
      />

      <div className="flex justify-end">
        <button type="submit" className="btn btn-primary">
          <Save className="h-4 w-4" aria-hidden="true" />
          Save changes
        </button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/*  Banner photo field (upload or paste URL)                                  */
/* -------------------------------------------------------------------------- */

function BannerPhotoField({ userId, value }: { userId: string; value: string }) {
  const [url, setUrl] = useState(value);
  const [error, setError] = useState<string | null>(null);

  const save = (next: string) => {
    const trimmed = next.trim();
    if (trimmed && !isImageUrl(trimmed)) {
      setError('Enter a full https:// image URL, or leave empty to use the color template.');
      return;
    }
    setError(null);
    setUrl(trimmed);
    useDB.getState().updateUser(userId, { profile: { bannerUrl: trimmed } });
  };

  return (
    <div className="space-y-3">
      <Field
        label="Banner photo"
        htmlFor="profile-banner-url"
        optional
        error={error ?? undefined}
        hint="Recommended size: 1600 × 320 px (5:1 wide). It displays at 128 px tall on phones and 160 px on desktop — object-cover crops the rest. PNG, JPG, or WEBP up to 2 MB."
      >
        <ImagePicker
          id="profile-banner-file"
          value={value}
          onChange={(next) => {
            setError(null);
            setUrl(next);
            useDB.getState().updateUser(userId, { profile: { bannerUrl: next } });
          }}
          maxDimension={1600}
          previewClassName="h-16 w-28"
          hint="PNG, JPG, WEBP, or SVG · up to 2 MB · resized to 1600px automatically"
        />
        <input
          id="profile-banner-url"
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onBlur={(event) => save(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              save(event.currentTarget.value);
            }
          }}
          placeholder="https://example.com/banner.jpg"
          className="input mt-2"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy('profile-banner-url', error)}
        />
      </Field>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Password form                                                             */
/* -------------------------------------------------------------------------- */

function PasswordForm() {
  const me = useCurrentUser();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);

  const errors: Record<string, string> = {};
  if (attempted) {
    if (!current) errors.current = 'Enter your current password.';
    if (next.length < 6) errors.next = 'Use at least 6 characters.';
    if (confirm !== next) errors.confirm = 'Passwords do not match.';
  }

  if (!me) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (!current || next.length < 6 || confirm !== next) return;
    setPending(true);
    try {
      if (!(await verifyPassword(current, me.passwordHash))) {
        toast.error('Password not changed', 'Your current password is incorrect.');
        return;
      }
      const passwordHash = await hashNewPassword(next);
      const result = useDB.getState().setUserPassword(me.id, passwordHash);
      if (!result.ok) {
        toast.error('Password not changed', result.error ?? 'Something went wrong.');
        return;
      }
      toast.success('Password changed', 'Use your new password the next time you sign in.');
      setCurrent('');
      setNext('');
      setConfirm('');
      setAttempted(false);
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Current password" htmlFor="password-current" required error={errors.current}>
          <input
            id="password-current"
            type="password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            className="input"
            autoComplete="current-password"
            required
            aria-required="true"
            aria-invalid={errors.current ? true : undefined}
            aria-describedby={describedBy('password-current', errors.current)}
          />
        </Field>
        <Field label="New password" htmlFor="password-new" required error={errors.next} hint="At least 6 characters.">
          <input
            id="password-new"
            type="password"
            value={next}
            onChange={(event) => setNext(event.target.value)}
            className="input"
            autoComplete="new-password"
            required
            minLength={6}
            aria-required="true"
            aria-invalid={errors.next ? true : undefined}
            aria-describedby={describedBy('password-new', errors.next, 'At least 6 characters.')}
          />
        </Field>
        <Field label="Confirm new password" htmlFor="password-confirm" required error={errors.confirm}>
          <input
            id="password-confirm"
            type="password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className="input"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={errors.confirm ? true : undefined}
            aria-describedby={describedBy('password-confirm', errors.confirm)}
          />
        </Field>
      </div>
      <div className="flex justify-end">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          {pending ? 'Updating…' : 'Update password'}
        </button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/*  Portfolio item modal                                                      */
/* -------------------------------------------------------------------------- */

function PortfolioItemModal({
  userId,
  item,
  onClose,
}: {
  userId: string;
  item: PortfolioItem | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const [title, setTitle] = useState(item?.title ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? '');
  const [link, setLink] = useState(item?.link ?? '');
  const [tags, setTags] = useState<string[]>(item ? [...item.tags] : []);
  const [attempted, setAttempted] = useState(false);

  const errors: Record<string, string> = {};
  if (attempted) {
    if (title.trim().length < 2) errors.title = 'Give the project a short title.';
    if (link.trim() && !isHttpUrl(link.trim())) errors.link = 'Use a full https:// URL (or leave it blank).';
    if (description.length > 400) errors.description = 'Keep the description under 400 characters.';
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (title.trim().length < 2) return;
    if (link.trim() && !isHttpUrl(link.trim())) return;
    if (description.length > 400) return;
    const input = { title, description, imageUrl, link, tags };
    if (item) {
      useDB.getState().updatePortfolioItem(userId, item.id, input);
      toast.success('Project updated', `“${title.trim()}” was saved.`);
    } else {
      useDB.getState().addPortfolioItem(userId, input);
      toast.success('Project added', `“${title.trim()}” is now in your portfolio.`);
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={item ? 'Edit project' : 'Add a project'}
      description="Show recruiters what you’ve built — a title, a short write-up, and a link if you have one."
      footer={
        <>
          <button type="button" className="btn btn-secondary sm:min-w-[96px]" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="portfolio-item-form" className="btn btn-primary sm:min-w-[140px]">
            {item ? 'Save changes' : 'Add project'}
          </button>
        </>
      }
    >
      <form id="portfolio-item-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Project title" htmlFor="item-title" required error={errors.title}>
          <input
            id="item-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="input"
            placeholder="e.g. Redesign of the checkout flow"
            required
            autoFocus
            aria-required="true"
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={describedBy('item-title', errors.title)}
          />
        </Field>

        <Field label="Description" htmlFor="item-description" optional error={errors.description}>
          <textarea
            id="item-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="What it is, your role, and the outcome."
            className="textarea"
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={describedBy('item-description', errors.description)}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Project link" htmlFor="item-link" optional error={errors.link}>
            <input
              id="item-link"
              type="url"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              className="input"
              placeholder="https://github.com/you/project"
              aria-invalid={errors.link ? true : undefined}
              aria-describedby={describedBy('item-link', errors.link)}
            />
          </Field>
          <Field label="Cover image" htmlFor="item-image" optional>
            <ImagePicker
              id="item-image"
              value={imageUrl}
              onChange={setImageUrl}
              previewClassName="h-16 w-16"
              uploadLabel="Upload cover"
            />
          </Field>
        </div>

        <TagInput
          id="item-tags"
          label="Tags"
          value={tags}
          onChange={setTags}
          placeholder="React, UI design, case study"
          optional
        />
      </form>
    </Modal>
  );
}
