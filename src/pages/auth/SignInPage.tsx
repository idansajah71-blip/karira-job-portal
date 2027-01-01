import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Loader2, LogIn } from 'lucide-react';
import { Field, describedBy } from '../../components/ui/Form';
import { AuthCard } from './AuthCard';
import { isStaff, useAuth } from '../../lib/auth';
import { useDocumentTitle } from '../../lib/hooks';

export function SignInPage() {
  useDocumentTitle('Sign in');
  const signIn = useAuth((s) => s.signIn);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') ?? '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await signIn(email, password);
      if (result.error) {
        setError(result.error);
        return;
      }
      const target = next.startsWith('/') ? next : isStaff(result.user) ? '/admin' : '/profile';
      navigate(target, { replace: true });
    } finally {
      setPending(false);
    }
  };

  const signupHref = next.startsWith('/') ? `/signup?next=${encodeURIComponent(next)}` : '/signup';

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to manage your profile, portfolio, and applications."
      footer={
        <>
          New to Karira?{' '}
          <Link to={signupHref} className="font-semibold text-brand transition-colors hover:text-slate-950">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium leading-snug text-rose-700"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <Field label="Email address" htmlFor="signin-email" required>
          <input
            id="signin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input"
            placeholder="you@example.com"
            autoComplete="email"
            required
            autoFocus
            aria-describedby={describedBy('signin-email')}
          />
        </Field>

        <Field label="Password" htmlFor="signin-password" required>
          <input
            id="signin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input"
            placeholder="Your password"
            autoComplete="current-password"
            required
            aria-describedby={describedBy('signin-password')}
          />
        </Field>

        <button type="submit" className="btn btn-primary w-full" disabled={pending}>
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          )}
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Demo admin</p>
        <p className="mt-1 font-mono text-xs text-slate-600">admin@karira.id · admin123</p>
      </div>
    </AuthCard>
  );
}
