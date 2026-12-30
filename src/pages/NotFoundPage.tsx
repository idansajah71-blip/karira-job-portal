import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { useDocumentTitle } from '../lib/hooks';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="bg-hero">
      <div className="container-page flex flex-col items-center py-20 text-center sm:py-28">
        <span className="eyebrow">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Error 404
        </span>
        <p className="mt-5 font-display text-7xl font-extrabold tracking-tight text-slate-950 sm:text-8xl">404</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">We couldn’t find that page</h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-600">
          The link may be broken or the page may have moved. Let’s get you back to something useful.
        </p>
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
          <Link to="/" className="btn btn-primary btn-lg">
            Back to home
          </Link>
          <Link to="/jobs" className="btn btn-secondary btn-lg">
            Browse open roles
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
