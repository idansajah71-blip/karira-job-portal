import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock } from 'lucide-react';
import type { Article } from '../../types';
import { ArticleCover } from '../ui/Media';
import { cn, formatDate, initials, readTime } from '../../lib/utils';

function AuthorLine({ article, className }: { article: Article; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-[11px] font-bold text-brand-strong"
        aria-hidden="true"
      >
        {initials(article.author || 'Editorial Team')}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-slate-800">{article.author || 'Editorial Team'}</p>
        <p className="truncate text-xs text-slate-500">{formatDate(article.publishedAt)}</p>
      </div>
    </div>
  );
}

export function ArticleCard({ article, variant = 'default' }: { article: Article; variant?: 'default' | 'wide' }) {
  const path = `/articles/${article.slug}`;

  if (variant === 'wide') {
    return (
      <article className="card card-hover group grid overflow-hidden lg:grid-cols-2">
        <Link to={path} className="block focus-visible:outline-offset-4" aria-label={article.title} tabIndex={-1}>
          <ArticleCover article={article} showText={false} className="h-56 w-full sm:h-72 lg:h-full lg:min-h-[340px]" />
        </Link>
        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-warning">Featured</span>
            <span className="badge badge-brand">{article.category}</span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {readTime(article.content)} min read
            </span>
          </div>
          <h3 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-[1.75rem]">
            <Link to={path} className="transition-colors group-hover:text-brand-strong">
              {article.title}
            </Link>
          </h3>
          <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-slate-600">{article.excerpt}</p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <AuthorLine article={article} />
            <Link to={path} className="btn btn-primary btn-sm" aria-label={`Read article: ${article.title}`}>
              Read article
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="card card-hover group flex h-full flex-col overflow-hidden">
      <Link to={path} className="block" aria-label={article.title} tabIndex={-1}>
        <ArticleCover article={article} showText={false} className="aspect-[16/9] w-full" />
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-brand">{article.category}</span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {readTime(article.content)} min read
          </span>
        </div>
        <h3 className="mt-3 text-lg font-bold leading-snug text-slate-950">
          <Link to={path} className="line-clamp-2 transition-colors group-hover:text-brand-strong">
            {article.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">{article.excerpt}</p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <AuthorLine article={article} />
          <Link
            to={path}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand transition-colors hover:text-brand-strong"
            aria-label={`Read ${article.title}`}
          >
            Read
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
