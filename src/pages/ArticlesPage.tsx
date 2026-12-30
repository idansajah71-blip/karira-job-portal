import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search, SearchX, X } from 'lucide-react';
import { useDB } from '../lib/store';
import { useDocumentTitle } from '../lib/hooks';
import { pluralize, safeDate } from '../lib/utils';
import { ArticleCard } from '../components/public/ArticleCard';
import { EmptyState } from '../components/ui/Misc';

export function ArticlesPage() {
  useDocumentTitle('Career Journal');
  const articles = useDB((s) => s.articles);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const published = useMemo(
    () =>
      articles
        .filter((a) => a.status === 'published')
        .sort((a, b) => (safeDate(b.publishedAt)?.getTime() ?? 0) - (safeDate(a.publishedAt)?.getTime() ?? 0)),
    [articles],
  );

  const categories = useMemo(
    () => Array.from(new Set(published.map((a) => a.category.trim()).filter(Boolean))),
    [published],
  );

  const activeCategory = category !== 'All' && !categories.includes(category) ? 'All' : category;
  const hasFilters = query.trim().length > 0 || activeCategory !== 'All';

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return published.filter((article) => {
      if (activeCategory !== 'All' && article.category !== activeCategory) return false;
      if (!needle) return true;
      return [article.title, article.excerpt, article.category, article.author, ...article.tags]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [published, activeCategory, query]);

  // The featured treatment is only used when browsing unfiltered.
  const heroArticle = !hasFilters ? (filtered.find((a) => a.featured) ?? filtered[0]) : undefined;
  const rest = heroArticle ? filtered.filter((a) => a.id !== heroArticle.id) : filtered;

  const clear = () => {
    setQuery('');
    setCategory('All');
  };

  return (
    <>
      <section className="border-b border-slate-200/80 bg-slate-50/70">
        <div className="container-page py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
            <ol className="flex items-center gap-1.5">
              <li>
                <Link to="/" className="transition-colors hover:text-slate-900">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-slate-800">
                Career Journal
              </li>
            </ol>
          </nav>
          <div className="mt-4 max-w-2xl">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Career Journal</h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
              Practical, honest advice for job seekers in Indonesia — resumes, interviews, growth, and the future of
              work. {published.length > 0 ? `${pluralize(published.length, 'article')} and counting.` : ''}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-4">
            <div className="card flex w-full max-w-md items-center gap-2 p-1.5">
              <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <label htmlFor="articles-search" className="sr-only">
                Search articles
              </label>
              <input
                id="articles-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search articles by topic or keyword"
                className="h-10 w-full min-w-0 border-0 bg-transparent px-1 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus-visible:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Clear article search"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {categories.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter articles by category">
                {['All', ...categories].map((item) => {
                  const active = activeCategory === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      aria-pressed={active}
                      className={
                        active
                          ? 'rounded-full border border-slate-900 bg-slate-900 px-3.5 py-1.5 text-[13px] font-semibold text-white transition-colors'
                          : 'rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50'
                      }
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="container-page py-8 lg:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600" aria-live="polite">
            Showing <span className="font-semibold text-slate-900">{filtered.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{published.length}</span>{' '}
            {published.length === 1 ? 'article' : 'articles'}
          </p>
          {hasFilters ? (
            <button type="button" onClick={clear} className="btn btn-ghost btn-sm">
              <X className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>

        {filtered.length === 0 ? (
          published.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No articles published yet"
              description="Career guides and workplace insights will appear here once they are published from the employer studio."
              action={
                <Link to="/admin/articles/new" className="btn btn-primary">
                  Write an article
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title="No articles match your search"
              description="Try a different keyword or choose another category — or clear the filters to read everything."
              action={
                <button type="button" className="btn btn-primary" onClick={clear}>
                  Clear filters
                </button>
              }
            />
          )
        ) : (
          <div className="space-y-8">
            {heroArticle ? <ArticleCard article={heroArticle} variant="wide" /> : null}
            {rest.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </>
  );
}
