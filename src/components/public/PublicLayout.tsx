import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  Heart,
  LogIn,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  Phone,
  Plus,
  UserPlus,
  X,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useLockBodyScroll } from '../../lib/hooks';
import { ROLE_LABELS, isStaff, useAuth, useCurrentUser } from '../../lib/auth';
import { cn } from '../../lib/utils';
import { Logo } from '../ui/Media';
import { UserAvatar, UserMenu } from '../UserMenu';

function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

/* -------------------------------------------------------------------------- */
/*  Announcement bar                                                          */
/* -------------------------------------------------------------------------- */

const ANNOUNCEMENT_KEY = 'karira-announcement-dismissed';

function AnnouncementBar() {
  const enabled = useDB((s) => s.appearance.announcementEnabled);
  const text = useDB((s) => s.appearance.announcementText);
  const [dismissedText, setDismissedText] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem(ANNOUNCEMENT_KEY) ?? '';
    } catch {
      return '';
    }
  });

  if (!enabled || !text.trim() || dismissedText === text) return null;

  const dismiss = () => {
    setDismissedText(text);
    try {
      window.sessionStorage.setItem(ANNOUNCEMENT_KEY, text);
    } catch {
      /* session storage can be unavailable in private modes — dismiss still works for this page view */
    }
  };

  return (
    <div className="relative z-50" style={{ background: '#0b1226' }}>
      <div className="container-page flex items-center justify-center gap-2 py-2 pr-8 text-center text-[13px] font-medium leading-snug text-slate-100">
        <Megaphone className="hidden h-4 w-4 shrink-0 text-accent sm:block" aria-hidden="true" />
        <p className="min-w-0">{text}</p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        aria-label="Dismiss announcement"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Header                                                                    */
/* -------------------------------------------------------------------------- */

function NavItems({ onNavigate, variant }: { onNavigate?: () => void; variant: 'desktop' | 'mobile' }) {
  const navItems = useDB((s) => s.navItems);
  const visible = navItems.filter((item) => item.visible);

  if (visible.length === 0) {
    return variant === 'desktop' ? null : (
      <p className="rounded-xl bg-slate-50 px-3 py-3 text-sm text-slate-500">
        No navigation links are visible. You can add some in Admin → Navigation.
      </p>
    );
  }

  return (
    <>
      {visible.map((item) => {
        if (isExternal(item.href)) {
          return (
            <a
              key={item.id}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onNavigate}
              className={
                variant === 'desktop'
                  ? 'inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950'
                  : 'flex items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950'
              }
            >
              {item.label}
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </a>
          );
        }
        if (variant === 'desktop') {
          return (
            <NavLink
              key={item.id}
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) =>
                cn(
                  'relative rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'font-semibold text-slate-950' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive ? (
                    <span className="absolute inset-x-3 -bottom-[15px] h-0.5 rounded-full bg-brand" aria-hidden="true" />
                  ) : null}
                </>
              )}
            </NavLink>
          );
        }
        return (
          <NavLink
            key={item.id}
            to={item.href}
            end={item.href === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-medium transition-colors',
                isActive ? 'bg-brand-soft text-brand-strong' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950',
              )
            }
          >
            {item.label}
          </NavLink>
        );
      })}
    </>
  );
}

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const location = useLocation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const savedCount = useDB((s) => s.savedJobIds.length);
  const brandName = useDB((s) => s.appearance.brandName);
  const me = useCurrentUser();
  const signOut = useAuth((s) => s.signOut);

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
      const nodes = Array.from(
        panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      ).filter((el) => el.offsetParent !== null);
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

  // Close when the route changes.
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[75] lg:hidden">
      <div className="animate-fade-in absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        className="animate-drawer-right absolute inset-y-0 right-0 flex w-[min(88vw,360px)] flex-col overflow-hidden bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <Link to="/" onClick={onClose} className="rounded-lg">
            <Logo />
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            <NavItems variant="mobile" onNavigate={onClose} />
          </nav>

          {me ? (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center gap-3">
                <UserAvatar user={me} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-950">{me.name}</p>
                  <p className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {ROLE_LABELS[me.role]}
                  </p>
                </div>
              </div>
              <div className="mt-3.5 flex flex-col gap-2">
                <Link to="/profile" onClick={onClose} className="btn btn-secondary w-full">
                  My profile
                </Link>
                {isStaff(me) ? (
                  <Link to="/admin" onClick={onClose} className="btn btn-primary w-full">
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                    Dashboard
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    signOut();
                  }}
                  className="btn btn-ghost w-full text-rose-600"
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Your account</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Sign in to manage your profile and portfolio — or create an account to start applying.
              </p>
              <div className="mt-3.5 flex flex-col gap-2">
                <Link to="/signin" onClick={onClose} className="btn btn-primary w-full">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign in
                </Link>
                <Link to="/signup" onClick={onClose} className="btn btn-secondary w-full">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Create account
                </Link>
                <Link to="/admin/jobs/new" onClick={onClose} className="btn btn-ghost w-full">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Post a job
                </Link>
              </div>
            </div>
          )}
        </div>
        <div className="safe-bottom border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
          <div className="flex items-center justify-between">
            <Link to="/saved" onClick={onClose} className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-slate-950">
              <Heart className="h-4 w-4" aria-hidden="true" />
              {savedCount} saved {savedCount === 1 ? 'job' : 'jobs'}
            </Link>
            <span className="truncate pl-3">{brandName}</span>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const savedCount = useDB((s) => s.savedJobIds.length);
  const me = useCurrentUser();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const wasDrawerOpenRef = useRef(false);

  // Close the drawer and return focus to the trigger when the viewport grows to desktop.
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (mql.matches) setMobileOpen(false);
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const closeDrawer = useCallback(() => {
    setMobileOpen(false);
  }, []);

  // Only restore focus to the menu button when the drawer actually closes — never on page load.
  useEffect(() => {
    if (wasDrawerOpenRef.current && !mobileOpen) {
      menuButtonRef.current?.focus({ preventScroll: true });
    }
    wasDrawerOpenRef.current = mobileOpen;
  }, [mobileOpen]);

  return (
    <>
      <AnnouncementBar />
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" className="shrink-0 rounded-lg" aria-label="Go to homepage">
            <Logo />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
            <NavItems variant="desktop" />
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {me ? (
              <>
                {isStaff(me) ? (
                  <>
                    <Link to="/admin" className="btn btn-ghost btn-sm">
                      Dashboard
                    </Link>
                    <Link to="/admin/jobs/new" className="btn btn-primary btn-sm">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Post a job
                    </Link>
                  </>
                ) : null}
                <UserMenu user={me} />
              </>
            ) : (
              <>
                <Link to="/signin" className="btn btn-ghost btn-sm">
                  Sign in
                </Link>
                <Link to="/admin/jobs/new" className="btn btn-primary btn-sm">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Post a job
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 lg:hidden">
            {me ? <UserMenu user={me} hideName /> : null}
            <Link
              to="/saved"
              className="relative grid h-10 w-10 place-items-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
              aria-label={`Saved jobs (${savedCount})`}
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              {savedCount > 0 ? (
                <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-brand-contrast">
                  {savedCount > 9 ? '9+' : savedCount}
                </span>
              ) : null}
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-haspopup="dialog"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <MobileDrawer open={mobileOpen} onClose={closeDrawer} />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Footer                                                                    */
/* -------------------------------------------------------------------------- */

const EMPLOYER_LINKS = [
  { label: 'Employer dashboard', href: '/admin' },
  { label: 'Post a job', href: '/admin/jobs/new' },
  { label: 'Applications', href: '/admin/applications' },
  { label: 'Application form fields', href: '/admin/custom-fields' },
  { label: 'Data & backup', href: '/admin/data' },
];

function Footer() {
  const appearance = useDB((s) => s.appearance);
  const navItems = useDB((s) => s.navItems);
  const visibleNav = navItems.filter((item) => item.visible);
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden text-slate-300" style={{ background: '#0b1226' }}>
      <div
        className="pointer-events-none absolute -right-32 -top-40 h-96 w-96 rounded-full opacity-20 blur-3xl"
        style={{ background: 'var(--brand)' }}
        aria-hidden="true"
      />
      <div className="container-page relative py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_0.9fr_1.1fr]">
          <div>
            <Link to="/" className="inline-block rounded-lg" aria-label="Go to homepage">
              <Logo variant="light" />
            </Link>
            <p className="mt-4 text-sm font-semibold text-white">{appearance.tagline}</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-400">{appearance.footerText}</p>
          </div>

          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">Explore</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {(visibleNav.length > 0
                ? visibleNav
                : [
                    { id: 'f_jobs', label: 'Jobs', href: '/jobs' },
                    { id: 'f_companies', label: 'Companies', href: '/companies' },
                    { id: 'f_articles', label: 'Career Journal', href: '/articles' },
                  ]
              ).map((item) => (
                <li key={item.id}>
                  {isExternal(item.href) ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-400 transition-colors hover:text-white"
                    >
                      {item.label}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link to={item.href} className="text-slate-400 transition-colors hover:text-white">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">For employers</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {EMPLOYER_LINKS.map((item) => (
                <li key={item.href}>
                  <Link to={item.href} className="text-slate-400 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">Get in touch</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {appearance.contactEmail ? (
                <li>
                  <a
                    href={`mailto:${appearance.contactEmail}`}
                    className="inline-flex items-start gap-2.5 text-slate-400 transition-colors hover:text-white"
                  >
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    <span className="break-all">{appearance.contactEmail}</span>
                  </a>
                </li>
              ) : null}
              {appearance.contactPhone ? (
                <li>
                  <a
                    href={`tel:${appearance.contactPhone.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-start gap-2.5 text-slate-400 transition-colors hover:text-white"
                  >
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    <span>{appearance.contactPhone}</span>
                  </a>
                </li>
              ) : null}
              {appearance.contactAddress ? (
                <li className="flex items-start gap-2.5 text-slate-400">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                  <span className="leading-relaxed">{appearance.contactAddress}</span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {appearance.brandName}. All rights reserved.
          </p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              Demo workspace — data stays in your browser.
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}

/* -------------------------------------------------------------------------- */
/*  Layout                                                                    */
/* -------------------------------------------------------------------------- */

export function PublicLayout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-900 focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
