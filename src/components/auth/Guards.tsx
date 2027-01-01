import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { isAdmin, isStaff, useAuth, useCurrentUser } from '../../lib/auth';
import { Logo } from '../ui/Media';

/** Path+query of the page the visitor was trying to reach (for ?next=). */
function useNextParam(): string {
  const location = useLocation();
  return encodeURIComponent(location.pathname + location.search);
}

/** Requires any signed-in account; otherwise sends the visitor to sign in. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const next = useNextParam();
  if (!user) return <Navigate to={`/signin?next=${next}`} replace />;
  return <>{children}</>;
}

/** Requires the HRD or admin role — the guard for the whole /admin studio. */
export function RequireStaff({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const next = useNextParam();
  if (!user) return <Navigate to={`/signin?next=${next}`} replace />;
  if (!isStaff(user)) return <NotAuthorized />;
  return <>{children}</>;
}

/** Requires the full admin role (site settings, data, users). */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const next = useNextParam();
  if (!user) return <Navigate to={`/signin?next=${next}`} replace />;
  if (!isAdmin(user)) return <NotAuthorized />;
  return <>{children}</>;
}

export function NotAuthorized() {
  const user = useCurrentUser();
  const signOut = useAuth((s) => s.signOut);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Link to="/" aria-label="Go to homepage" className="rounded-lg">
          <Logo />
        </Link>
        <Link to="/" className="btn btn-ghost btn-sm">
          Back to site
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="card w-full max-w-md p-7 text-center sm:p-9">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-xl font-bold text-slate-950">You don’t have access to this area</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {user ? (
              <>
                Your account (<span className="font-semibold text-slate-700">{user.email}</span>) is a{' '}
                <span className="font-semibold text-slate-700">{user.role === 'user' ? 'member' : user.role}</span> account.
                The employer studio is for HRD and admin accounts.
              </>
            ) : (
              'Sign in with an HRD or admin account to continue.'
            )}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link to="/" className="btn btn-primary">
              Go to homepage
            </Link>
            {user ? (
              <button type="button" className="btn btn-secondary" onClick={() => signOut()}>
                Sign out & switch account
              </button>
            ) : (
              <Link to="/signin" className="btn btn-secondary">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
