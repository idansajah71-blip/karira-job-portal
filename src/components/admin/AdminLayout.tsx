import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Compass,
  DatabaseBackup,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Newspaper,
  Palette,
  Plus,
  Users2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useDB } from '../../lib/store';
import { useLockBodyScroll } from '../../lib/hooks';
import { ROLE_LABELS, useAuth, useCurrentUser } from '../../lib/auth';
import { cn } from '../../lib/utils';
import { Logo } from '../ui/Media';
import { UserAvatar } from '../UserMenu';

interface NavEntry {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV_GROUPS: Array<{ label: string; items: NavEntry[] }> = [
  {
    label: 'Overview',
    items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true }],
  },
  {
    label: 'Hiring',
    items: [
      { to: '/admin/jobs', label: 'Jobs', icon: Briefcase },
      { to: '/admin/applications', label: 'Applications', icon: Inbox },
      { to: '/admin/companies', label: 'Companies', icon: Building2 },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/admin/articles', label: 'Career Journal', icon: Newspaper },
      { to: '/admin/custom-fields', label: 'Application form', icon: ListChecks },
    ],
  },
  {
    label: 'People',
    items: [{ to: '/admin/users', label: 'Users & roles', icon: Users2 }],
  },
  {
    label: 'Site',
    items: [
      { to: '/admin/appearance', label: 'Appearance', icon: Palette },
      { to: '/admin/navigation', label: 'Navigation', icon: Compass },
      { to: '/admin/data', label: 'Data & backup', icon: DatabaseBackup },
    ],
  },
];

const ALL_ENTRIES = NAV_GROUPS.flatMap((group) => group.items);

/** HRD accounts only see hiring-related pages; settings belong to admins. */
const HRD_PATHS = new Set(['/admin', '/admin/jobs', '/admin/applications']);

function navGroupsFor(role: 'admin' | 'hrd' | 'user'): Array<{ label: string; items: NavEntry[] }> {
  if (role === 'admin') return NAV_GROUPS;
  return NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((entry) => HRD_PATHS.has(entry.to)) })).filter(
    (group) => group.items.length > 0,
  );
}

function isEntryActive(entry: NavEntry, pathname: string): boolean {
  if (entry.exact) return pathname === entry.to || pathname === `${entry.to}/`;
  return pathname === entry.to || pathname.startsWith(`${entry.to}/`);
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useLocation().pathname;
  const newApplications = useDB((s) => s.applications.filter((a) => a.status === 'new').length);
  const user = useCurrentUser();
  const signOut = useAuth((s) => s.signOut);
  const groups = navGroupsFor(user?.role ?? 'user');

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <Link to="/admin" onClick={onNavigate} className="rounded-lg" aria-label="Employer studio dashboard">
          <Logo />
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
          {user && user.role === 'admin' ? 'Admin studio' : 'Employer studio'}
        </p>
        <nav aria-label="Employer studio" className="space-y-5">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((entry) => {
                  const active = isEntryActive(entry, pathname);
                  const Icon = entry.icon;
                  return (
                    <Link
                      key={entry.to}
                      to={entry.to}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn('admin-link', active && 'admin-link-active')}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                      {entry.to === '/admin/applications' && newApplications > 0 ? (
                        <span
                          className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold leading-none text-brand-contrast"
                          aria-label={`${newApplications} new applications`}
                        >
                          {newApplications}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="shrink-0 space-y-3 border-t border-slate-100 p-3">
        {user ? (
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
            <UserAvatar user={user} className="h-8 w-8 text-[11px]" />
            <div className="min-w-0 flex-1">
              <Link
                to="/profile"
                onClick={onNavigate}
                className="block truncate text-sm font-bold text-slate-900 transition-colors hover:text-slate-600"
              >
                {user.name}
              </Link>
              <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => signOut()}
              aria-label="Sign out"
              title="Sign out"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
        <Link to="/" onClick={onNavigate} className="btn btn-secondary w-full">
          View public site
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </Link>
        <p className="flex items-center gap-2 px-1 text-[11px] leading-relaxed text-slate-500">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
          Changes save automatically in this browser.
        </p>
      </div>
    </div>
  );
}

function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) return undefined;
    const raf = window.requestAnimationFrame(() => closeRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')).filter(
        (el) => el.offsetParent !== null,
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[75] lg:hidden">
      <div className="animate-fade-in absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Employer studio navigation"
        className="animate-drawer-left absolute inset-y-0 left-0 w-[min(86vw,310px)] overflow-hidden bg-white shadow-2xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <SidebarContent onNavigate={onClose} />
      </div>
    </div>,
    document.body,
  );
}

export function AdminLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeEntry = [...ALL_ENTRIES].sort((a, b) => b.to.length - a.to.length).find((entry) => isEntryActive(entry, location.pathname));
  const closeSidebar = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    if (location.pathname !== '/admin') {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-900 focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white lg:block">
        <SidebarContent />
      </aside>

      <MobileSidebar open={mobileOpen} onClose={closeSidebar} />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <nav aria-label="Breadcrumb" className="min-w-0 text-sm text-slate-500">
              <ol className="flex min-w-0 items-center gap-1.5">
                <li className="hidden sm:block">Employer studio</li>
                <li className="hidden sm:block" aria-hidden="true">
                  /
                </li>
                <li className="min-w-0 truncate font-semibold text-slate-900">{activeEntry?.label ?? 'Dashboard'}</li>
              </ol>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/" className="btn btn-ghost btn-sm hidden sm:inline-flex">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View site
            </Link>
            <Link to="/admin/jobs/new" className="btn btn-primary btn-sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Post a job
            </Link>
          </div>
        </header>

        <main id="admin-main" className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
