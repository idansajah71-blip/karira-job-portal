import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/ui/Media';

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Shared full-page shell for the sign in / sign up screens. */
export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-canvas">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 h-[26rem] w-[44rem] -translate-x-1/2 rounded-full opacity-[0.14] blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--brand) 0%, transparent 70%)' }}
      />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Link to="/" aria-label="Go to homepage" className="rounded-lg">
          <Logo />
        </Link>
        <Link to="/" className="btn btn-ghost btn-sm">
          Back to site
        </Link>
      </header>
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-[430px]">
          <div className="card p-6 sm:p-8">
            <h1 className="text-xl font-bold text-slate-950 sm:text-2xl">{title}</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          {footer ? <p className="mt-5 text-center text-sm leading-relaxed text-slate-500">{footer}</p> : null}
        </div>
      </main>
    </div>
  );
}
