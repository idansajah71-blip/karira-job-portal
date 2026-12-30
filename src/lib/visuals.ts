import {
  Briefcase,
  Code2,
  GraduationCap,
  Headphones,
  HeartPulse,
  Landmark,
  LineChart,
  Megaphone,
  MessagesSquare,
  Newspaper,
  Palette,
  PenLine,
  Settings2,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface CategoryVisual {
  icon: LucideIcon;
  /** Tailwind classes for an icon tile. */
  tile: string;
}

const JOB_CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  Technology: { icon: Code2, tile: 'bg-sky-50 text-sky-600' },
  Design: { icon: Palette, tile: 'bg-violet-50 text-violet-600' },
  Finance: { icon: Landmark, tile: 'bg-emerald-50 text-emerald-600' },
  Marketing: { icon: Megaphone, tile: 'bg-rose-50 text-rose-600' },
  'Human Resources': { icon: Users, tile: 'bg-amber-50 text-amber-600' },
  'Customer Service': { icon: Headphones, tile: 'bg-cyan-50 text-cyan-700' },
  Operations: { icon: Settings2, tile: 'bg-slate-100 text-slate-600' },
  Sales: { icon: TrendingUp, tile: 'bg-orange-50 text-orange-600' },
  Education: { icon: GraduationCap, tile: 'bg-indigo-50 text-indigo-600' },
  Healthcare: { icon: HeartPulse, tile: 'bg-pink-50 text-pink-600' },
};

const FALLBACK_VISUALS: CategoryVisual[] = [
  { icon: Briefcase, tile: 'bg-blue-50 text-blue-600' },
  { icon: LineChart, tile: 'bg-teal-50 text-teal-600' },
  { icon: PenLine, tile: 'bg-fuchsia-50 text-fuchsia-600' },
  { icon: MessagesSquare, tile: 'bg-lime-50 text-lime-700' },
];

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

export function jobCategoryVisual(category: string): CategoryVisual {
  const known = JOB_CATEGORY_VISUALS[category];
  if (known) return known;
  const key = category.trim().toLowerCase();
  const aliases: Array<[string, string]> = [
    ['tech', 'Technology'],
    ['software', 'Technology'],
    ['engineer', 'Technology'],
    ['data', 'Technology'],
    ['design', 'Design'],
    ['creative', 'Design'],
    ['financ', 'Finance'],
    ['account', 'Finance'],
    ['market', 'Marketing'],
    ['growth', 'Marketing'],
    ['human', 'Human Resources'],
    ['people', 'Human Resources'],
    ['hr', 'Human Resources'],
    ['customer', 'Customer Service'],
    ['support', 'Customer Service'],
    ['operat', 'Operations'],
    ['sale', 'Sales'],
    ['business', 'Sales'],
    ['educat', 'Education'],
    ['teach', 'Education'],
    ['health', 'Healthcare'],
    ['medic', 'Healthcare'],
  ];
  for (const [needle, mapped] of aliases) {
    if (key.includes(needle)) return JOB_CATEGORY_VISUALS[mapped];
  }
  return FALLBACK_VISUALS[hashString(key) % FALLBACK_VISUALS.length];
}

export interface CoverTheme {
  icon: LucideIcon;
  from: string;
  to: string;
  accent: string;
}

const ARTICLE_COVER_THEMES: Record<string, CoverTheme> = {
  'Career Advice': { icon: PenLine, from: '#1e3a8a', to: '#2447e0', accent: '#fbbf24' },
  Workplace: { icon: Briefcase, from: '#0f766e', to: '#14b8a6', accent: '#fde68a' },
  'Interview Tips': { icon: MessagesSquare, from: '#5b21b6', to: '#8b5cf6', accent: '#fca5a5' },
  'Career Growth': { icon: TrendingUp, from: '#9a3412', to: '#f97316', accent: '#fde68a' },
  'Industry Insights': { icon: LineChart, from: '#155e75', to: '#0ea5e9', accent: '#fbcfe8' },
};

const COVER_FALLBACKS: CoverTheme[] = [
  { icon: Newspaper, from: '#1e3a8a', to: '#3b82f6', accent: '#fbbf24' },
  { icon: PenLine, from: '#0f766e', to: '#2dd4bf', accent: '#fde68a' },
  { icon: MessagesSquare, from: '#5b21b6', to: '#a78bfa', accent: '#fca5a5' },
  { icon: TrendingUp, from: '#9a3412', to: '#fb923c', accent: '#fef08a' },
];

export function articleCoverTheme(category: string): CoverTheme {
  const known = ARTICLE_COVER_THEMES[category];
  if (known) return known;
  return COVER_FALLBACKS[hashString(category.trim().toLowerCase()) % COVER_FALLBACKS.length];
}
