import type { Currency, Job, SalaryPeriod } from '../types';

/* -------------------------------------------------------------------------- */
/*  Class names & ids                                                         */
/* -------------------------------------------------------------------------- */

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function uid(prefix = 'id'): string {
  try {
    return `${prefix}_${crypto.randomUUID()}`;
  } catch {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

/* -------------------------------------------------------------------------- */
/*  Slugs                                                                     */
/* -------------------------------------------------------------------------- */

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80);
}

export function uniqueSlug(base: string, existing: string[], fallback = 'item'): string {
  const root = slugify(base) || fallback;
  if (!existing.includes(root)) return root;
  let n = 2;
  while (existing.includes(`${root}-${n}`)) n += 1;
  return `${root}-${n}`;
}

export function copySlug(base: string, existing: string[]): string {
  const root = slugify(base) || 'item';
  const first = `${root}-copy`;
  if (!existing.includes(first)) return first;
  let n = 2;
  while (existing.includes(`${first}-${n}`)) n += 1;
  return `${first}-${n}`;
}

/* -------------------------------------------------------------------------- */
/*  Validation helpers                                                        */
/* -------------------------------------------------------------------------- */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const PHONE_RE = /^[+]?[\d\s().-]{8,20}$/;
const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  const v = value.trim();
  return PHONE_RE.test(v) && v.replace(/\D/g, '').length >= 8;
}

export function isHexColor(value: string): boolean {
  return HEX_RE.test(value.trim());
}

export function normalizeHex(value: string): string {
  let v = value.trim().toLowerCase();
  if (!HEX_RE.test(v)) return v;
  if (v.length === 4) {
    v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  }
  return v;
}

export function toExternalUrl(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const url = new URL(trimmed);
    return Boolean(url.hostname) && (url.hostname.includes('.') || url.hostname === 'localhost');
  } catch {
    return false;
  }
}

/** True for a full http(s) image URL or an inline data:image/… payload (uploads). */
export function isImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (/^data:image\//i.test(trimmed)) return true;
  return isHttpUrl(trimmed);
}

export function isValidNavHref(value: string): boolean {
  const v = value.trim();
  if (v.startsWith('/') && !v.startsWith('//')) return !/\s/.test(v);
  return isHttpUrl(v);
}

/* -------------------------------------------------------------------------- */
/*  Numbers & text                                                            */
/* -------------------------------------------------------------------------- */

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : plural ?? `${singular}s`}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

export function wordCount(value: string): number {
  const words = value.trim().match(/[A-Za-z0-9\u00C0-\u024F]+/g);
  return words ? words.length : 0;
}

export function readTime(content: string): number {
  return Math.max(1, Math.round(wordCount(content) / 200));
}

export function parseNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).replace(/[^\d.-]/g, ''));
  if (!Number.isFinite(n)) return null;
  return n;
}

export function formatNumber(value: number, locale = 'en-US'): string {
  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch {
    return String(value);
  }
}

/* -------------------------------------------------------------------------- */
/*  Dates                                                                     */
/* -------------------------------------------------------------------------- */

export function safeDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value?: string | null): string {
  const d = safeDate(value);
  if (!d) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateShort(value?: string | null): string {
  const d = safeDate(value);
  if (!d) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateTime(value?: string | null): string {
  const d = safeDate(value);
  if (!d) return '—';
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

export function dateInputValue(value?: string | null): string {
  const d = safeDate(value);
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dateInputToISO(value: string): string | null {
  if (!value) return null;
  const d = new Date(`${value}T09:00:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function daysAgoISO(days: number, hourOffset = 9): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hourOffset, 0, 0, 0);
  return d.toISOString();
}

export function daysFromNowISO(days: number, hourOffset = 18): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hourOffset, 0, 0, 0);
  return d.toISOString();
}

export function timeAgo(value?: string | null): string {
  const d = safeDate(value);
  if (!d) return '—';
  const diff = Date.now() - d.getTime();
  const future = diff < 0;
  const abs = Math.abs(diff);
  const minutes = Math.floor(abs / 60000);
  const hours = Math.floor(abs / 3600000);
  const days = Math.floor(abs / 86400000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return future ? `in ${minutes} min` : `${minutes} min ago`;
  if (hours < 24) return future ? `in ${hours} hour${hours === 1 ? '' : 's'}` : `${hours} hour${hours === 1 ? '' : 's'} ago`;
  if (days === 1) return future ? 'Tomorrow' : 'Yesterday';
  if (days < 7) return future ? `in ${days} days` : `${days} days ago`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return future ? `in ${weeks} week${weeks === 1 ? '' : 's'}` : `${weeks} week${weeks === 1 ? '' : 's'} ago`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return future ? `in ${months} month${months === 1 ? '' : 's'}` : `${months} month${months === 1 ? '' : 's'} ago`;
  }
  return formatDate(value);
}

export function closingInfo(value?: string | null): { label: string; tone: 'normal' | 'soon' | 'closed' } | null {
  const d = safeDate(value);
  if (!d) return null;
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);
  const diffDays = Math.ceil((end.getTime() - Date.now()) / 86400000);
  if (diffDays < 0) return { label: `Closed on ${formatDate(value)}`, tone: 'closed' };
  if (diffDays === 0) return { label: 'Closes today', tone: 'soon' };
  if (diffDays <= 7) return { label: `Closes in ${diffDays} day${diffDays === 1 ? '' : 's'}`, tone: 'soon' };
  return { label: `Closes on ${formatDate(value)}`, tone: 'normal' };
}

/* -------------------------------------------------------------------------- */
/*  Salary formatting                                                         */
/* -------------------------------------------------------------------------- */

const CURRENCY_SYMBOL: Record<Currency, string> = { IDR: 'Rp', USD: '$', SGD: 'S$' };

function compactMoney(amount: number, currency: Currency): string {
  const symbol = CURRENCY_SYMBOL[currency] ?? currency;
  if (currency === 'IDR') {
    if (amount >= 1_000_000_000) return `${symbol} ${trimZero(amount / 1_000_000_000)}B`;
    if (amount >= 1_000_000) return `${symbol} ${trimZero(amount / 1_000_000)}M`;
    if (amount >= 1_000) return `${symbol} ${trimZero(amount / 1_000)}K`;
    return `${symbol} ${formatNumber(amount, 'id-ID')}`;
  }
  if (amount >= 10_000) return `${symbol}${trimZero(amount / 1_000)}k`;
  return `${symbol}${formatNumber(amount)}`;
}

function trimZero(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function exactMoney(amount: number, currency: Currency): string {
  const symbol = CURRENCY_SYMBOL[currency] ?? currency;
  const locale = currency === 'IDR' ? 'id-ID' : 'en-US';
  return `${symbol} ${formatNumber(amount, locale)}`;
}

function hasSalary(job: Pick<Job, 'salaryMin' | 'salaryMax'>): boolean {
  const min = job.salaryMin ?? null;
  const max = job.salaryMax ?? null;
  return (min !== null && min > 0) || (max !== null && max > 0);
}

function periodLabel(period: SalaryPeriod): string {
  switch (period) {
    case 'year':
      return 'year';
    case 'hour':
      return 'hour';
    case 'project':
      return 'project';
    default:
      return 'month';
  }
}

export function formatSalaryCompact(job: Pick<Job, 'salaryMin' | 'salaryMax' | 'currency' | 'salaryPeriod'>): string | null {
  if (!hasSalary(job)) return null;
  const currency = CURRENCIES_SAFE(job.currency);
  const period = periodLabel(job.salaryPeriod);
  const min = job.salaryMin && job.salaryMin > 0 ? job.salaryMin : null;
  const max = job.salaryMax && job.salaryMax > 0 ? job.salaryMax : null;
  if (min !== null && max !== null) {
    if (min === max) return `${compactMoney(min, currency)} / ${period}`;
    return `${compactMoney(min, currency)} – ${compactMoney(max, currency)} / ${period}`;
  }
  if (min !== null) return `From ${compactMoney(min, currency)} / ${period}`;
  return `Up to ${compactMoney(max as number, currency)} / ${period}`;
}

export function formatSalaryFull(job: Pick<Job, 'salaryMin' | 'salaryMax' | 'currency' | 'salaryPeriod'>): string {
  if (!hasSalary(job)) return 'Salary not disclosed';
  const currency = CURRENCIES_SAFE(job.currency);
  const period = periodLabel(job.salaryPeriod);
  const min = job.salaryMin && job.salaryMin > 0 ? job.salaryMin : null;
  const max = job.salaryMax && job.salaryMax > 0 ? job.salaryMax : null;
  if (min !== null && max !== null) {
    if (min === max) return `${exactMoney(min, currency)} per ${period}`;
    return `${exactMoney(min, currency)} – ${exactMoney(max, currency)} per ${period}`;
  }
  if (min !== null) return `From ${exactMoney(min, currency)} per ${period}`;
  return `Up to ${exactMoney(max as number, currency)} per ${period}`;
}

function CURRENCIES_SAFE(value: string): Currency {
  return value === 'USD' || value === 'SGD' || value === 'IDR' ? value : 'IDR';
}

/* -------------------------------------------------------------------------- */
/*  Colors                                                                    */
/* -------------------------------------------------------------------------- */

function hexToRgb(hex: string): [number, number, number] {
  const v = normalizeHex(hex);
  if (!HEX_RE.test(v)) return [36, 71, 224];
  return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Mix color A with color B. weightA is the share of A (0..1). */
export function mixHex(a: string, b: string, weightA: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 * weightA + r2 * (1 - weightA), g1 * weightA + g2 * (1 - weightA), b1 * weightA + b2 * (1 - weightA));
}

export function darken(hex: string, amount: number): string {
  return mixHex(hex, '#000000', 1 - amount);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function contrastText(hex: string): string {
  return contrastRatio(hex, '#ffffff') >= 4.5 ? '#ffffff' : '#0f172a';
}

export function buildColorTokens(primary: string, accent: string): Record<string, string> {
  const p = HEX_RE.test(primary) ? normalizeHex(primary) : '#2447e0';
  const a = HEX_RE.test(accent) ? normalizeHex(accent) : '#f59e0b';
  return {
    '--brand': p,
    '--brand-strong': darken(p, 0.2),
    '--brand-soft': mixHex(p, '#ffffff', 0.13),
    '--brand-softer': mixHex(p, '#ffffff', 0.06),
    '--brand-contrast': contrastText(p),
    '--accent': a,
    '--accent-strong': darken(a, 0.18),
    '--accent-soft': mixHex(a, '#ffffff', 0.16),
    '--accent-contrast': contrastText(a),
  };
}

export function isTooLightForText(hex: string): boolean {
  return contrastRatio(normalizeHex(hex), '#ffffff') < 3;
}

export const BRAND_COLOR_PRESETS = [
  { name: 'Royal Blue', primary: '#2447E0', accent: '#F59E0B' },
  { name: 'Emerald', primary: '#0B7A5A', accent: '#F4B740' },
  { name: 'Violet', primary: '#5B3FD9', accent: '#F97362' },
  { name: 'Teal', primary: '#0E7490', accent: '#FB923C' },
  { name: 'Crimson', primary: '#BE2F4B', accent: '#F2B33D' },
  { name: 'Graphite', primary: '#1F2937', accent: '#3B82F6' },
];

export interface BannerTemplate {
  id: string;
  label: string;
  /** CSS background (gradient) for the public profile cover. */
  css: string;
}

/** Color templates for the public profile banner (used when no banner photo is set). */
export const BANNER_TEMPLATES: BannerTemplate[] = [
  { id: 'brand', label: 'Brand', css: 'linear-gradient(120deg, var(--color-brand) 0%, var(--color-accent) 100%)' },
  { id: 'ocean', label: 'Ocean', css: 'linear-gradient(120deg, #2447E0 0%, #0EA5E9 100%)' },
  { id: 'sunset', label: 'Sunset', css: 'linear-gradient(120deg, #DB2777 0%, #F59E0B 100%)' },
  { id: 'forest', label: 'Forest', css: 'linear-gradient(120deg, #059669 0%, #65A30D 100%)' },
  { id: 'violet', label: 'Violet', css: 'linear-gradient(120deg, #5B3FD9 0%, #C026D3 100%)' },
  { id: 'coral', label: 'Coral', css: 'linear-gradient(120deg, #BE2F4B 0%, #F97362 100%)' },
  { id: 'slate', label: 'Slate', css: 'linear-gradient(120deg, #1F2937 0%, #64748B 100%)' },
];

export const BANNER_TEMPLATE_IDS = BANNER_TEMPLATES.map((t) => t.id) as [string, ...string[]];

export function bannerTemplateCss(id: string | undefined): string {
  return BANNER_TEMPLATES.find((t) => t.id === id)?.css ?? BANNER_TEMPLATES[0].css;
}
