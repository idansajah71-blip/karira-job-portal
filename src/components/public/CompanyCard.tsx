import { Link } from 'react-router-dom';
import { ArrowRight, Building2, MapPin, Star, Users } from 'lucide-react';
import type { Company } from '../../types';
import { CompanyLogo } from '../ui/Media';
import { pluralize } from '../../lib/utils';

export function CompanyCard({ company, openRoles }: { company: Company; openRoles: number }) {
  return (
    <Link
      to={`/companies/${company.slug}`}
      className="card card-hover group flex h-full flex-col p-5 sm:p-6"
      aria-label={`View ${company.name} company profile`}
    >
      <div className="flex items-start justify-between gap-3">
        <CompanyLogo company={company} size="lg" />
        {company.featured ? (
          <span className="badge badge-warning shrink-0">
            <Star className="h-3 w-3 fill-current" aria-hidden="true" />
            Featured
          </span>
        ) : null}
      </div>

      <div className="mt-4 min-w-0">
        <h3 className="line-clamp-2 text-[1.05rem] font-bold leading-snug text-slate-950 transition-colors group-hover:text-brand-strong">
          {company.name}
        </h3>
        <p className="mt-1 inline-flex max-w-full items-center gap-1.5 text-sm text-slate-600">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">{company.industry || 'Industry not specified'}</span>
        </p>
      </div>

      <p className="mt-4 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">{company.about}</p>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          {company.location || 'Indonesia'}
        </span>
        {company.size ? (
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {company.size} employees
          </span>
        ) : null}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-sm font-semibold text-brand-strong">
          {openRoles > 0 ? `${pluralize(openRoles, 'open role')}` : 'No open roles right now'}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 transition-colors group-hover:text-brand-strong">
          View company
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
