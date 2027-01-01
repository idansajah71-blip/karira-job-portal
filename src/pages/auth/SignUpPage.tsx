import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Loader2, UserPlus } from 'lucide-react';
import { Field, describedBy } from '../../components/ui/Form';
import { useToast } from '../../components/ui/Toast';
import { AuthCard } from './AuthCard';
import { useAuth } from '../../lib/auth';
import { useDocumentTitle } from '../../lib/hooks';

export function SignUpPage() {
  useDocumentTitle('Create account');
  const signUp = useAuth((s) => s.signUp);
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const next = params.get('next') ?? '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (password !== confirm) {
      setError('Passwords do not match — try again.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await signUp({ name, email, password });
      if (result.error) {
        setError(result.error);
        return;
      }
      toast.success('Account created', 'Your Karira account is ready — your profile is waiting.');
      navigate(next.startsWith('/') ? next : '/profile', { replace: true });
    } finally {
      setPending(false);
    }
  };

  const signinHref = next.startsWith('/') ? `/signin?next=${encodeURIComponent(next)}` : '/signin';

  return (
    <AuthCard
      title="Create your account"
      subtitle="Build a profile, showcase your portfolio, and apply to jobs in minutes."
      footer={
        <>
          Already have an account?{' '}
          <Link to={signinHref} className="font-semibold text-brand transition-colors hover:text-slate-950">
            Sign in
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

        <Field label="Full name" htmlFor="signup-name" required>
          <input
            id="signup-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input"
            placeholder="e.g. Nadia Putri"
            autoComplete="name"
            required
            autoFocus
            aria-describedby={describedBy('signup-name')}
          />
        </Field>

        <Field label="Email address" htmlFor="signup-email" required>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input"
            placeholder="you@example.com"
            autoComplete="email"
            required
            aria-describedby={describedBy('signup-email')}
          />
        </Field>

        <Field
          label="Password"
          htmlFor="signup-password"
          required
          hint="At least 6 characters."
        >
          <input
            id="signup-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input"
            placeholder="Create a password"
            autoComplete="new-password"
            required
            minLength={6}
            aria-describedby={describedBy('signup-password', undefined, 'At least 6 characters.')}
          />
        </Field>

        <Field label="Confirm password" htmlFor="signup-confirm" required>
          <input
            id="signup-confirm"
            type="password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className="input"
            placeholder="Repeat your password"
            autoComplete="new-password"
            required
            aria-describedby={describedBy('signup-confirm')}
          />
        </Field>

        <button type="submit" className="btn btn-primary w-full" disabled={pending}>
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          )}
          {pending ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthCard>
  );
}
