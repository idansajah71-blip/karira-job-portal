import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogOut, User as UserIcon } from 'lucide-react';
import type { User } from '../types';
import { ROLE_LABELS, isStaff, useAuth } from '../lib/auth';
import { cn } from '../lib/utils';

/** Avatar image when set, otherwise coloured initials. */
export function UserAvatar({ user, className }: { user: User; className?: string }) {
  const src = user.profile.avatarUrl.trim();
  if (src) {
    return <img src={src} alt="" className={cn('h-9 w-9 shrink-0 rounded-full object-cover', className)} />;
  }
  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase() || '?';
  return (
    <span
      aria-hidden="true"
      className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-[12px] font-bold text-brand-contrast', className)}
    >
      {initials}
    </span>
  );
}

interface UserMenuProps {
  user: User;
  align?: 'left' | 'right';
  /** Hide the name next to the avatar (compact variants). */
  hideName?: boolean;
  triggerClassName?: string;
}

export function UserMenu({ user, align = 'right', hideName = false, triggerClassName }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const signOut = useAuth((s) => s.signOut);

  // Close when navigating so the menu never lingers over a new page.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const staff = isStaff(user);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        className={cn(
          'flex items-center gap-2 rounded-full border border-transparent py-1 pl-1 pr-2 transition-colors hover:border-slate-200 hover:bg-slate-50',
          triggerClassName,
        )}
      >
        <UserAvatar user={user} />
        {hideName ? null : (
          <span className="hidden max-w-[9rem] truncate text-sm font-semibold text-slate-700 xl:block">{user.name}</span>
        )}
        <span
          aria-hidden="true"
          className={cn(
            'hidden h-4 w-4 place-items-center text-slate-400 sm:grid',
            open ? 'rotate-180' : '',
          )}
        >
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </span>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account"
          className={cn(
            'absolute top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3.5">
            <UserAvatar user={user} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-950">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 ring-1 ring-slate-200">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
          <div className="p-1.5">
            <Link
              to="/profile"
              role="menuitem"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              <UserIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
              My profile
            </Link>
            {staff ? (
              <Link
                to="/admin"
                role="menuitem"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
              >
                <LayoutDashboard className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Dashboard
              </Link>
            ) : null}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                signOut();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
