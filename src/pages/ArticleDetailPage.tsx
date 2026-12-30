import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Clock, Share2, Tag } from 'lucide-react';
import { useDB } from '../lib/store';
import { copyToClipboard, useDocumentTitle } from '../lib/hooks';
import { formatDate, initials, readTime, safeDate } from '../lib/utils';
import { ArticleBody } from '../components/ArticleBody';
import { ArticleCard } from '../components/public/ArticleCard';
import { ArticleCover } from '../components/ui/Media';
import { EmptyState, SectionHeading } from '../components/ui/Misc';
import { useToast } from '../components/ui/Toast';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const article = useDB((s) => s.articles.find((a) => a.slug === slug));
  const allArticles = useDB((s) => s.articles);
  const toast = useToast();
  useDocumentTitle(article && article.status === 'published' ? article.title : 'Article unavailable');

  if (!article || article.status !== 'published') {
    return (
      <div className="container-page py-12 sm:py-16">
        <EmptyState
          icon={BookOpen}
          title={article ? 'This article isn’t published yet' : 'Article not found'}
          description="It may have been moved or unpublished. Head back to the Career Journal to find more practical advice."
          action={
            <>
              <Link to="/articles" className="btn btn-primary">
                Back to Career Journal
              </Link>
              <Link to="/jobs" className="btn btn-secondary">
                Browse open roles
              </Link>
            </>
          }
        />
      </div>
    );
  }

  const related = allArticles
    .filter((a) => a.status === 'published' && a.id !== article.id)
    .sort((a, b) => {
      const sameA = a.category === article.category ? 1 : 0;
      const sameB = b.category === article.category ? 1 : 0;
      return sameB - sameA || (safeDate(b.publishedAt)?.getTime() ?? 0) - (safeDate(a.publishedAt)?.getTime() ?? 0);
    })
    .slice(0, 3);

  const onCopy = async () => {
    const ok = await copyToClipboard(window.location.href);
    if (ok) toast.success('Link copied', 'Share this article with anyone.');
    else toast.error('Could not copy link', 'Copy the address from your browser bar instead.');
  };

  return (
    <div className="pb-16 sm:pb-20">
      <div className="border-b border-slate-200/80 bg-slate-50/70">
        <div className="container-narrow py-4">
          <nav aria-label="Breadcrumb" className="min-w-0 text-sm text-slate-500">
            <ol className="flex min-w-0 items-center gap-1.5">
              <li className="shrink-0">
                <Link to="/" className="transition-colors hover:text-slate-900">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="shrink-0">
                <Link to="/articles" className="transition-colors hover:text-slate-900">
                  Career Journal
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="min-w-0 truncate font-medium text-slate-800" aria-current="page">
                {article.title}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <article className="container-page pt-8 sm:pt-10">
        <header className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/articles" className="badge badge-brand">
              {article.category || 'Career Journal'}
            </Link>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {readTime(article.content)} min read
            </span>
            {article.featured ? <span className="badge badge-warning">Featured</span> : null}
          </div>

          <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.15] tracking-tight text-slate-950 sm:text-4xl lg:text-[2.7rem]">
            {article.title}
          </h1>
          {article.excerpt ? (
            <p className="mt-4 text-pretty text-lg leading-relaxed text-slate-600">{article.excerpt}</p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-slate-100 py-4">
            <div className="flex items-center gap-3">
              <span
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand-strong"
                aria-hidden="true"
              >
                {initials(article.author || 'Editorial Team')}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">{article.author || 'Editorial Team'}</p>
                <p className="text-xs text-slate-500">
                  {article.authorRole ? `${article.authorRole} · ` : ''}
                  {formatDate(article.publishedAt)}
                </p>
              </div>
            </div>
            <button type="button" onClick={onCopy} className="btn btn-secondary btn-sm">
              <Share2 className="h-4 w-4" aria-hidden="true" />
              Copy link
            </button>
          </div>
        </header>

        <div className="mx-auto mt-8 max-w-4xl">
          <ArticleCover
            article={article}
            showText={false}
            className="aspect-[16/8] w-full rounded-[calc(var(--app-radius-card)+6px)] sm:aspect-[16/7]"
          />
        </div>

        <div className="container-narrow mt-10 !px-0">
          <ArticleBody content={article.content} />
        </div>

        {article.tags.length > 0 ? (
          <div className="mx-auto mt-10 flex max-w-3xl flex-wrap items-center gap-2 border-t border-slate-100 pt-6">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              Tags
            </span>
            {article.tags.map((tag) => (
              <span key={tag} className="chip">
                {tag}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mx-auto mt-10 flex max-w-3xl flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-3.5">
            <span
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-slate-900 text-sm font-bold text-white"
              aria-hidden="true"
            >
              {initials(article.author || 'Editorial Team')}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Written by</p>
              <p className="mt-0.5 text-sm font-bold text-slate-950">{article.author || 'Editorial Team'}</p>
              {article.authorRole ? <p className="text-xs text-slate-500">{article.authorRole}</p> : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/articles" className="btn btn-secondary btn-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All articles
            </Link>
            <Link to="/jobs" className="btn btn-primary btn-sm">
              Browse jobs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>

      {related.length > 0 ? (
        <section className="container-page mt-14">
          <SectionHeading
            eyebrow="Keep reading"
            title="More from the Career Journal"
            action={
              <Link to="/articles" className="btn btn-secondary">
                View all articles
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ArticleCard key={item.id} article={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
