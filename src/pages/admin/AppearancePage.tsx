import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  AlertTriangle,
  Eye,
  Megaphone,
  Palette,
  RotateCcw,
  Save,
  Search,
  Undo2,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { RADIUS_LABELS, RADIUS_TOKENS, useDocumentTitle } from '../../lib/hooks';
import { DEFAULT_APPEARANCE } from '../../lib/seed';
import {
  BRAND_COLOR_PRESETS,
  buildColorTokens,
  cn,
  contrastText,
  isHexColor,
  isImageUrl,
  isTooLightForText,
  isValidEmail,
  normalizeHex,
} from '../../lib/utils';
import { RADIUS_OPTIONS, type AppearanceSettings, type RadiusStyle } from '../../types';
import {
  describedBy,
  ErrorSummary,
  Field,
  SegmentedControl,
  Switch,
  type SegmentedOption,
} from '../../components/ui/Form';
import { ConfirmDialog } from '../../components/ui/Modal';
import { ImagePicker } from '../../components/ui/ImageField';
import { AdminPageHeader } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

const LIMITS = {
  brandName: 24,
  tagline: 70,
  heroEyebrow: 60,
  heroTitle: 100,
  heroSubtitle: 400,
  heroSearchPlaceholder: 60,
  announcementText: 180,
  footerText: 360,
  contactPhone: 40,
  contactAddress: 160,
} as const;

type AppearanceErrors = Partial<Record<keyof AppearanceSettings, string>>;

function validateAppearance(values: AppearanceSettings): AppearanceErrors {
  const e: AppearanceErrors = {};
  if (!values.brandName.trim()) e.brandName = 'Brand name is required.';
  else if (values.brandName.trim().length > LIMITS.brandName) e.brandName = `Keep the brand name under ${LIMITS.brandName} characters so it fits the header.`;
  if (values.logoUrl?.trim() && !isImageUrl(values.logoUrl)) {
    e.logoUrl = 'Enter a full image URL starting with https://, upload an image, or leave empty for the default mark.';
  }
  if (values.tagline.trim().length > LIMITS.tagline) e.tagline = `Keep the tagline under ${LIMITS.tagline} characters.`;
  if (!isHexColor(values.primaryColor)) e.primaryColor = 'Enter a valid hex color, e.g. #2447E0.';
  if (!isHexColor(values.accentColor)) e.accentColor = 'Enter a valid hex color, e.g. #F59E0B.';
  if (values.heroEyebrow.trim().length > LIMITS.heroEyebrow) e.heroEyebrow = `Keep the eyebrow under ${LIMITS.heroEyebrow} characters.`;
  if (!values.heroTitle.trim()) e.heroTitle = 'Hero title is required.';
  else if (values.heroTitle.trim().length > LIMITS.heroTitle) e.heroTitle = `Keep the hero title under ${LIMITS.heroTitle} characters.`;
  if (values.heroSubtitle.trim().length > LIMITS.heroSubtitle) e.heroSubtitle = `Keep the subtitle under ${LIMITS.heroSubtitle} characters.`;
  if (values.heroSearchPlaceholder.trim().length > LIMITS.heroSearchPlaceholder) e.heroSearchPlaceholder = `Keep the placeholder under ${LIMITS.heroSearchPlaceholder} characters.`;
  if (values.announcementText.trim().length > LIMITS.announcementText) e.announcementText = `Keep the announcement under ${LIMITS.announcementText} characters.`;
  if (values.footerText.trim().length > LIMITS.footerText) e.footerText = `Keep the footer text under ${LIMITS.footerText} characters.`;
  if (values.contactEmail.trim() && !isValidEmail(values.contactEmail)) e.contactEmail = 'Enter a valid email address, or leave it empty.';
  if (values.contactPhone.trim().length > LIMITS.contactPhone) e.contactPhone = `Keep the phone number under ${LIMITS.contactPhone} characters.`;
  if (values.contactAddress.trim().length > LIMITS.contactAddress) e.contactAddress = `Keep the address under ${LIMITS.contactAddress} characters.`;
  return e;
}

function cleanAppearance(values: AppearanceSettings): AppearanceSettings {
  return {
    ...values,
    brandName: values.brandName.trim(),
    logoUrl: (values.logoUrl ?? '').trim(),
    tagline: values.tagline.trim(),
    primaryColor: normalizeHex(values.primaryColor).toUpperCase(),
    accentColor: normalizeHex(values.accentColor).toUpperCase(),
    heroEyebrow: values.heroEyebrow.trim(),
    heroTitle: values.heroTitle.trim(),
    heroSubtitle: values.heroSubtitle.trim(),
    heroSearchPlaceholder: values.heroSearchPlaceholder.trim(),
    announcementText: values.announcementText.trim(),
    footerText: values.footerText.trim(),
    contactEmail: values.contactEmail.trim(),
    contactPhone: values.contactPhone.trim(),
    contactAddress: values.contactAddress.trim(),
  };
}

function countLabel(value: string, max: number): string {
  return `${value.trim().length}/${max}`;
}

export function AppearancePage() {
  useDocumentTitle('Appearance · Employer studio');
  const toast = useToast();
  const appearance = useDB((s) => s.appearance);
  const navItems = useDB((s) => s.navItems);
  const updateAppearance = useDB((s) => s.updateAppearance);
  const resetAppearance = useDB((s) => s.resetAppearance);

  const [draft, setDraft] = useState<AppearanceSettings>(() => ({ ...appearance }));
  const [baseline, setBaseline] = useState<string>(() => JSON.stringify(appearance));
  const [attempted, setAttempted] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  // Keep the draft in sync when the saved settings change elsewhere (reset, import, other tab).
  useEffect(() => {
    setDraft({ ...appearance });
    setBaseline(JSON.stringify(appearance));
    setAttempted(false);
  }, [appearance]);

  const isDirty = JSON.stringify(draft) !== baseline;
  const liveErrors = useMemo(() => validateAppearance(draft), [draft]);
  const errors: AppearanceErrors = attempted ? liveErrors : {};
  const errorCount = Object.keys(liveErrors).length;

  function update<K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  const save = () => {
    setAttempted(true);
    const errs = validateAppearance(draft);
    if (Object.keys(errs).length > 0) {
      toast.error('Please fix the highlighted fields', `${Object.keys(errs).length} setting${Object.keys(errs).length === 1 ? ' needs' : 's need'} attention before saving.`);
      return;
    }
    updateAppearance(cleanAppearance(draft));
    toast.success('Appearance saved', 'The public site now uses your new colors, copy, and layout style.');
  };

  const discard = () => {
    setDraft({ ...appearance });
    setAttempted(false);
    toast.info('Changes discarded', 'Your saved appearance is unchanged.');
  };

  const confirmReset = () => {
    resetAppearance();
    setResetOpen(false);
    toast.success('Appearance reset', 'Colors, copy, and layout style are back to Karira’s defaults.');
  };

  /* Live preview values */
  const primaryOk = isHexColor(draft.primaryColor);
  const accentOk = isHexColor(draft.accentColor);
  const previewPrimary = primaryOk ? normalizeHex(draft.primaryColor) : DEFAULT_APPEARANCE.primaryColor;
  const previewAccent = accentOk ? normalizeHex(draft.accentColor) : DEFAULT_APPEARANCE.accentColor;
  const tokens = buildColorTokens(previewPrimary, previewAccent);
  const radius = RADIUS_TOKENS[draft.radius] ?? RADIUS_TOKENS.balanced;
  const previewStyle = {
    ...tokens,
    '--app-radius-card': radius.card,
    '--app-radius-control': radius.control,
  } as CSSProperties;

  const previewNav = navItems.filter((n) => n.visible).slice(0, 4);

  const radiusOptions: SegmentedOption<RadiusStyle>[] = RADIUS_OPTIONS.map((option) => ({
    value: option,
    label: RADIUS_LABELS[option].title,
    description: RADIUS_LABELS[option].description,
  }));

  return (
    <>
      <AdminPageHeader
        title="Appearance"
        description="Make Karira yours — brand colors, homepage copy, and contact details update the public site as soon as you save."
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset to defaults
            </button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={!isDirty}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Save changes
            </button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
        <p className="flex items-start gap-2 text-slate-600 sm:items-center">
          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-brand sm:mt-0" aria-hidden="true" />
          <span>
            {isDirty ? (
              <>
                <span className="font-semibold text-slate-900">Unsaved preview.</span> The public site still uses your saved
                settings until you click Save.
              </>
            ) : (
              <>
                <span className="font-semibold text-slate-900">Everything is saved.</span> The public site matches this preview.
              </>
            )}
          </span>
        </p>
        {isDirty ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700" role="status">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            Unsaved changes
          </span>
        ) : null}
      </div>

      {attempted && errorCount > 0 ? (
        <div className="mb-5">
          <ErrorSummary errors={liveErrors} title="Please fix these settings before saving" />
        </div>
      ) : null}

      <div className="grid items-start gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_380px] lg:pb-0">
        <div className="min-w-0 space-y-5">
          {/* Brand & colors */}
          <section className="card p-5 sm:p-6" aria-labelledby="appearance-brand-heading">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
                <Palette className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="appearance-brand-heading" className="text-base font-bold text-slate-950">
                  Brand &amp; colors
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">Used for buttons, links, highlights, and accents across the site.</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Brand name" htmlFor="ap-brand-name" required error={errors.brandName} labelExtra={countLabel(draft.brandName, LIMITS.brandName)}>
                  <input
                    id="ap-brand-name"
                    type="text"
                    value={draft.brandName}
                    onChange={(event) => update('brandName', event.target.value)}
                    placeholder="e.g. Karira"
                    className="input"
                    autoComplete="off"
                    aria-required="true"
                    aria-invalid={errors.brandName ? true : undefined}
                    aria-describedby={describedBy('ap-brand-name', errors.brandName)}
                  />
                </Field>
                <Field label="Tagline" htmlFor="ap-tagline" optional error={errors.tagline} labelExtra={countLabel(draft.tagline, LIMITS.tagline)}>
                  <input
                    id="ap-tagline"
                    type="text"
                    value={draft.tagline}
                    onChange={(event) => update('tagline', event.target.value)}
                    placeholder="Careers, made human."
                    className="input"
                    autoComplete="off"
                    aria-invalid={errors.tagline ? true : undefined}
                    aria-describedby={describedBy('ap-tagline', errors.tagline)}
                  />
                </Field>
              </div>

              <Field
                label="Brand logo"
                htmlFor="ap-logo-url"
                optional
                error={errors.logoUrl}
                hint="Shown in the header, mobile menu, and footer. Upload an image or paste a full https:// URL — leave empty for the default mark."
              >
                <ImagePicker
                  id="ap-logo-file"
                  value={draft.logoUrl ?? ''}
                  onChange={(next) => update('logoUrl', next)}
                  maxDimension={512}
                  previewClassName="h-16 w-16"
                />
                <input
                  id="ap-logo-url"
                  type="url"
                  value={draft.logoUrl ?? ''}
                  onChange={(event) => update('logoUrl', event.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="input mt-2"
                  autoComplete="off"
                  aria-invalid={errors.logoUrl ? true : undefined}
                  aria-describedby={describedBy('ap-logo-url', errors.logoUrl)}
                />
              </Field>

              <div>
                <p className="field-label">Color presets</p>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {BRAND_COLOR_PRESETS.map((preset) => {
                    const active =
                      previewPrimary.toLowerCase() === preset.primary.toLowerCase() &&
                      previewAccent.toLowerCase() === preset.accent.toLowerCase();
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          update('primaryColor', preset.primary.toUpperCase());
                          update('accentColor', preset.accent.toUpperCase());
                        }}
                        aria-pressed={active}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all',
                          active
                            ? 'border-brand bg-brand-softer shadow-[inset_0_0_0_1px_var(--brand)]'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
                        )}
                      >
                        <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
                          <span className="h-6 w-6 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: preset.primary }} />
                          <span className="h-6 w-6 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: preset.accent }} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold text-slate-900">{preset.name}</span>
                          <span className="block font-mono text-[10px] uppercase text-slate-400">{preset.primary}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <ColorField
                  id="ap-primary"
                  label="Primary color"
                  value={draft.primaryColor}
                  fallback={DEFAULT_APPEARANCE.primaryColor}
                  error={errors.primaryColor}
                  onChange={(value) => update('primaryColor', value)}
                  note={
                    primaryOk && isTooLightForText(previewPrimary) ? (
                      <span className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        This color is very light against white. Button text switches to dark automatically, but links and highlights
                        may be hard to read — try a slightly deeper shade.
                      </span>
                    ) : primaryOk ? (
                      <span className="mt-2 block text-xs text-slate-500">
                        Button text on this color:{' '}
                        <span className="font-semibold text-slate-700">{contrastText(previewPrimary) === '#ffffff' ? 'White' : 'Dark'}</span>{' '}
                        (chosen automatically for contrast).
                      </span>
                    ) : null
                  }
                />
                <ColorField
                  id="ap-accent"
                  label="Accent color"
                  value={draft.accentColor}
                  fallback={DEFAULT_APPEARANCE.accentColor}
                  error={errors.accentColor}
                  onChange={(value) => update('accentColor', value)}
                  note={
                    <span className="mt-2 block text-xs text-slate-500">
                      Used for small highlights, badges, and decorative glows. Pick something that complements your primary color.
                    </span>
                  }
                />
              </div>

              <div>
                <p className="field-label">Corner style</p>
                <SegmentedControl<RadiusStyle>
                  name="ap-radius"
                  value={draft.radius}
                  onChange={(value) => update('radius', value)}
                  options={radiusOptions}
                  ariaLabel="Corner style"
                  columns={3}
                />
              </div>
            </div>
          </section>

          {/* Hero */}
          <section className="card p-5 sm:p-6" aria-labelledby="appearance-hero-heading">
            <h2 id="appearance-hero-heading" className="text-base font-bold text-slate-950">
              Homepage hero
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">The first thing visitors read on your homepage.</p>

            <div className="mt-5 space-y-4">
              <Field label="Eyebrow text" htmlFor="ap-hero-eyebrow" optional error={errors.heroEyebrow} labelExtra={countLabel(draft.heroEyebrow, LIMITS.heroEyebrow)}>
                <input
                  id="ap-hero-eyebrow"
                  type="text"
                  value={draft.heroEyebrow}
                  onChange={(event) => update('heroEyebrow', event.target.value)}
                  placeholder="Curated openings across Indonesia"
                  className="input"
                  autoComplete="off"
                  aria-invalid={errors.heroEyebrow ? true : undefined}
                />
              </Field>

              <Field label="Headline" htmlFor="ap-hero-title" required error={errors.heroTitle} labelExtra={countLabel(draft.heroTitle, LIMITS.heroTitle)}>
                <textarea
                  id="ap-hero-title"
                  value={draft.heroTitle}
                  onChange={(event) => update('heroTitle', event.target.value)}
                  rows={2}
                  placeholder="Find work that fits the life you want."
                  className="textarea"
                  aria-required="true"
                  aria-invalid={errors.heroTitle ? true : undefined}
                  aria-describedby={describedBy('ap-hero-title', errors.heroTitle)}
                />
              </Field>

              <Field label="Subtitle" htmlFor="ap-hero-subtitle" optional error={errors.heroSubtitle} labelExtra={countLabel(draft.heroSubtitle, LIMITS.heroSubtitle)}>
                <textarea
                  id="ap-hero-subtitle"
                  value={draft.heroSubtitle}
                  onChange={(event) => update('heroSubtitle', event.target.value)}
                  rows={3}
                  placeholder="A short paragraph about what makes your job board different."
                  className="textarea"
                  aria-invalid={errors.heroSubtitle ? true : undefined}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Search bar placeholder" htmlFor="ap-hero-search" optional error={errors.heroSearchPlaceholder}>
                  <input
                    id="ap-hero-search"
                    type="text"
                    value={draft.heroSearchPlaceholder}
                    onChange={(event) => update('heroSearchPlaceholder', event.target.value)}
                    placeholder="Job title, skill, or company"
                    className="input"
                    autoComplete="off"
                    aria-invalid={errors.heroSearchPlaceholder ? true : undefined}
                  />
                </Field>
                <div className="flex items-end">
                  <div className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <Switch
                      checked={draft.showStats}
                      onChange={(checked) => update('showStats', checked)}
                      label="Show live stats"
                      description="Displays open roles, companies, and categories under the hero."
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Announcement */}
          <section className="card p-5 sm:p-6" aria-labelledby="appearance-announcement-heading">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-700">
                <Megaphone className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="appearance-announcement-heading" className="text-base font-bold text-slate-950">
                  Announcement bar
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">A slim strip at the very top of every public page.</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <Switch
                  checked={draft.announcementEnabled}
                  onChange={(checked) => update('announcementEnabled', checked)}
                  label="Show announcement bar"
                  description="Visitors can dismiss it for the rest of their session."
                />
              </div>
              <Field
                label="Announcement text"
                htmlFor="ap-announcement-text"
                optional
                error={errors.announcementText}
                hint="Keep it short and timely — one sentence works best."
                labelExtra={countLabel(draft.announcementText, LIMITS.announcementText)}
              >
                <input
                  id="ap-announcement-text"
                  type="text"
                  value={draft.announcementText}
                  onChange={(event) => update('announcementText', event.target.value)}
                  placeholder="Fresh this week: new roles in technology and design."
                  className="input"
                  autoComplete="off"
                  aria-invalid={errors.announcementText ? true : undefined}
                  aria-describedby={describedBy('ap-announcement-text', errors.announcementText, true)}
                />
              </Field>
              {draft.announcementEnabled && !draft.announcementText.trim() ? (
                <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  The bar is enabled but has no text, so nothing will show until you add a message or turn the bar off.
                </p>
              ) : null}
            </div>
          </section>

          {/* Footer & contact */}
          <section className="card p-5 sm:p-6" aria-labelledby="appearance-footer-heading">
            <h2 id="appearance-footer-heading" className="text-base font-bold text-slate-950">
              Footer &amp; contact details
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">Shown in the footer of every public page.</p>

            <div className="mt-5 space-y-4">
              <Field label="Footer description" htmlFor="ap-footer-text" optional error={errors.footerText} labelExtra={countLabel(draft.footerText, LIMITS.footerText)}>
                <textarea
                  id="ap-footer-text"
                  value={draft.footerText}
                  onChange={(event) => update('footerText', event.target.value)}
                  rows={3}
                  placeholder="One or two sentences about your job platform."
                  className="textarea"
                  aria-invalid={errors.footerText ? true : undefined}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact email" htmlFor="ap-contact-email" optional error={errors.contactEmail}>
                  <input
                    id="ap-contact-email"
                    type="email"
                    value={draft.contactEmail}
                    onChange={(event) => update('contactEmail', event.target.value)}
                    placeholder="hello@example.com"
                    className="input"
                    autoComplete="off"
                    aria-invalid={errors.contactEmail ? true : undefined}
                  />
                </Field>
                <Field label="Contact phone" htmlFor="ap-contact-phone" optional error={errors.contactPhone}>
                  <input
                    id="ap-contact-phone"
                    type="tel"
                    value={draft.contactPhone}
                    onChange={(event) => update('contactPhone', event.target.value)}
                    placeholder="+62 21 5089 2200"
                    className="input"
                    autoComplete="off"
                    aria-invalid={errors.contactPhone ? true : undefined}
                  />
                </Field>
              </div>
              <Field label="Office address" htmlFor="ap-contact-address" optional error={errors.contactAddress}>
                <input
                  id="ap-contact-address"
                  type="text"
                  value={draft.contactAddress}
                  onChange={(event) => update('contactAddress', event.target.value)}
                  placeholder="Jl. Jend. Sudirman Kav. 52, Jakarta"
                  className="input"
                  autoComplete="off"
                  aria-invalid={errors.contactAddress ? true : undefined}
                />
              </Field>
            </div>
          </section>

          <div className="hidden items-center justify-end gap-2.5 lg:flex">
            <button type="button" className="btn btn-secondary" onClick={discard} disabled={!isDirty}>
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              Discard changes
            </button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={!isDirty}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Save changes
            </button>
          </div>
        </div>

        {/* Live preview */}
        <aside className="min-w-0 lg:sticky lg:top-24" aria-label="Live appearance preview">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-bold text-slate-950">Live preview</p>
                <p className="text-xs text-slate-500">Updates as you edit — not saved yet.</p>
              </div>
              <span className="badge badge-neutral">Mini</span>
            </div>

            <div style={previewStyle} className="bg-white">
              {draft.announcementEnabled && draft.announcementText.trim() ? (
                <div className="bg-slate-900 px-3 py-1.5 text-center text-[10px] font-medium leading-snug text-white">
                  <span className="line-clamp-2">{draft.announcementText.trim()}</span>
                </div>
              ) : null}

              {/* Fake header */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-white/95 px-3.5 py-2.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-[calc(var(--app-radius-control)-2px)] text-[11px] font-extrabold"
                    style={{ background: 'linear-gradient(135deg, var(--brand), var(--brand-strong))', color: 'var(--brand-contrast)' }}
                    aria-hidden="true"
                  >
                    {(draft.brandName.trim() || 'K').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="truncate font-display text-[13px] font-extrabold tracking-tight text-slate-950">
                    {draft.brandName.trim() || 'Brand'}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-[10px] font-medium text-slate-500">
                  {previewNav.slice(0, 3).map((item, index) => (
                    <span key={item.id} className={index === 1 ? 'font-semibold text-brand' : undefined}>
                      {item.label}
                    </span>
                  ))}
                </span>
              </div>

              {/* Hero */}
              <div className="bg-hero px-3.5 py-4">
                {draft.heroEyebrow.trim() ? (
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-brand">
                    <span className="line-clamp-1">{draft.heroEyebrow.trim()}</span>
                  </p>
                ) : null}
                <p className="mt-1.5 line-clamp-3 font-display text-[17px] font-extrabold leading-tight tracking-tight text-slate-950">
                  {draft.heroTitle.trim() || 'Your headline here'}
                </p>
                {draft.heroSubtitle.trim() ? (
                  <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-slate-600">{draft.heroSubtitle.trim()}</p>
                ) : null}
                <div className="mt-3 flex items-center gap-1.5 rounded-[var(--app-radius-control)] border border-slate-200 bg-white p-1 pl-2.5 shadow-sm">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-slate-400">
                    {draft.heroSearchPlaceholder.trim() || 'Search jobs…'}
                  </span>
                  <span className="btn btn-primary btn-sm h-7 shrink-0 px-3 text-[11px]">Search</span>
                </div>
                {draft.showStats ? (
                  <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
                    {[
                      ['13', 'Open roles'],
                      ['8', 'Companies'],
                      ['10', 'Categories'],
                    ].map(([value, label]) => (
                      <div key={label} className="rounded-[var(--app-radius-control)] border border-white/70 bg-white/80 px-1 py-1.5">
                        <p className="font-display text-xs font-extrabold text-slate-950">{value}</p>
                        <p className="text-[9px] text-slate-500">{label}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Sample job card */}
              <div className="space-y-2 bg-slate-50/80 px-3.5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Sample job card</p>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-bold" style={{ color: 'var(--accent-contrast)' }}>
                    Featured
                  </span>
                </div>
                <div className="rounded-[var(--app-radius-card)] border border-slate-200 bg-white p-3 shadow-sm">
                  <div className="flex items-start gap-2.5">
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-[calc(var(--app-radius-control)+2px)] text-[10px] font-extrabold"
                      style={{ background: 'linear-gradient(135deg, var(--brand), var(--brand-strong))', color: 'var(--brand-contrast)' }}
                      aria-hidden="true"
                    >
                      ND
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-bold text-slate-950">Senior Frontend Engineer</p>
                      <p className="truncate text-[10px] text-slate-500">Nusantara Digital · Jakarta · Hybrid</p>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-slate-500">
                    Build fast, accessible interfaces for products used by millions across Indonesia.
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[9px] font-semibold text-brand-strong">Rp 18M – 28M / month</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-600">Full-time</span>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5">
                    <span className="btn btn-primary btn-sm h-7 flex-1 px-3 text-[11px]">Apply now</span>
                    <span className="btn btn-secondary btn-sm h-7 px-3 text-[11px]">Save</span>
                  </div>
                </div>
              </div>

              {/* Fake footer */}
              <div className="bg-slate-950 px-3.5 py-3">
                <p className="font-display text-[11px] font-bold text-white">{draft.brandName.trim() || 'Brand'}</p>
                {draft.footerText.trim() ? (
                  <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-slate-400">{draft.footerText.trim()}</p>
                ) : null}
                <p className="mt-2 text-[9px] text-slate-500">
                  {[draft.contactEmail.trim(), draft.contactPhone.trim(), draft.contactAddress.trim()].filter(Boolean).join(' · ') ||
                    'Add contact details to show them in the footer.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Primary</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-slate-700">
                <span className="h-3.5 w-3.5 rounded-full border border-slate-200" style={{ backgroundColor: previewPrimary }} aria-hidden="true" />
                {previewPrimary.toUpperCase()}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Accent</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-slate-700">
                <span className="h-3.5 w-3.5 rounded-full border border-slate-200" style={{ backgroundColor: previewAccent }} aria-hidden="true" />
                {previewAccent.toUpperCase()}
              </p>
            </div>
          </div>
        </aside>

        {/* Mobile sticky save bar */}
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex items-center gap-2.5 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_-18px_rgba(15,23,42,0.35)] backdrop-blur lg:hidden">
          <button type="button" className="btn btn-secondary flex-1" onClick={discard} disabled={!isDirty}>
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            Discard
          </button>
          <button type="button" className="btn btn-primary flex-[1.4]" onClick={save} disabled={!isDirty}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Save changes
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        tone="primary"
        title="Reset appearance to defaults?"
        description={
          <p>
            This restores Karira’s original brand name, colors, homepage copy, announcement bar, and footer details. Your jobs,
            companies, and articles aren’t affected. Save or discard afterwards as usual.
          </p>
        }
        confirmLabel="Reset to defaults"
        cancelLabel="Keep my settings"
        onCancel={() => setResetOpen(false)}
        onConfirm={confirmReset}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Color field (picker + hex)                                                */
/* -------------------------------------------------------------------------- */

function ColorField({
  id,
  label,
  value,
  fallback,
  error,
  onChange,
  note,
}: {
  id: string;
  label: string;
  value: string;
  fallback: string;
  error?: string;
  onChange: (value: string) => void;
  note?: ReactNode;
}) {
  const valid = isHexColor(value);
  return (
    <Field label={label} htmlFor={id} required error={error}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={valid ? normalizeHex(value) : fallback}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="h-11 w-12 shrink-0 cursor-pointer rounded-[var(--app-radius-control)] border border-slate-200 bg-white p-1"
          aria-label={`Pick ${label.toLowerCase()}`}
        />
        <input
          id={id}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={fallback}
          className="input font-mono text-[13px] uppercase"
          autoComplete="off"
          spellCheck={false}
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error)}
        />
      </div>
      {note}
    </Field>
  );
}
