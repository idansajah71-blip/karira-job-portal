import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Eye,
  EyeOff,
  Newspaper,
  Pencil,
  Plus,
  Search,
  SearchX,
  Trash2,
  X,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { articleToFormValues } from '../../lib/forms';
import { validateArticleForm } from '../../lib/validation';
import { formatDate, readTime, safeDate, timeAgo } from '../../lib/utils';
import type { Article } from '../../types';
import { ActionMenu, type ActionMenuItem } from '../../components/ui/ActionMenu';
import { ConfirmDialog } from '../../components/ui/Modal';
import { ArticleCover } from '../../components/ui/Media';
import { AdminPageHeader, ArticleStatusBadge, EmptyState } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

type StatusTab = 'all' | 'published' | 'draft';

export function AdminArticlesPage() {
  useDocumentTitle('Career Journal · Employer studio');
  const navigate = useNavigate();
  const toast = useToast();
  const articles = useDB((s) => s.articles);
  const setArticleStatus = useDB((s) => s.setArticleStatus);
  const deleteArticle = useDB((s) => s.deleteArticle);

  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [category, setCategory] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);

  const counts = useMemo(() => {
    const map: Record<StatusTab, number> = { all: articles.length, published: 0, draft: 0 };
    for (const article of articles) map[article.status] += 1;
    return map;
  }, [articles]);

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [articles],
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return articles
      .filter((article) => {
        if (statusTab !== 'all' && article.status !== statusTab) return false;
        if (category && article.category !== category) return false;
        if (!needle) return true;
        return [article.title, article.category, article.author, article.slug, ...article.tags]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => (safeDate(b.publishedAt)?.getTime() ?? 0) - (safeDate(a.publishedAt)?.getTime() ?? 0));
  }, [articles, statusTab, category, search]);

  const hasFilters = search.trim().length > 0 || statusTab !== 'all' || category !== '';
  const clearFilters = () => {
    setSearch('');
    setStatusTab('all');
    setCategory('');
  };

  const publishArticle = (article: Article) => {
    const errors = validateArticleForm(articleToFormValues(article), { articles, ignoreId: article.id });
    const messages = Object.values(errors);
    if (messages.length > 0) {
      toast.error(
        'This article isn’t ready to publish yet',
        `${messages[0]} Open the editor to fix ${messages.length === 1 ? 'it' : `${messages.length} issues`}.`,
      );
      return;
    }
    setArticleStatus(article.id, 'published');
    toast.success('Article published', `“${article.title}” is now live in the Career Journal.`);
  };

  const unpublishArticle = (article: Article) => {
    setArticleStatus(article.id, 'draft');
    toast.info('Article unpublished', `“${article.title}” is now a draft and hidden from the public site.`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const title = deleteTarget.title;
    deleteArticle(deleteTarget.id);
    setDeleteTarget(null);
    toast.success('Article deleted', `“${title}” was removed from the Career Journal.`);
  };

  const menuItems = (article: Article): ActionMenuItem[] => {
    const items: ActionMenuItem[] = [
      { label: 'Edit article', icon: Pencil, onSelect: () => navigate(`/admin/articles/${article.id}/edit`) },
    ];
    if (article.status === 'published') {
      items.push({
        label: 'View public page',
        icon: ExternalLink,
        onSelect: () => window.open(`/articles/${article.slug}`, '_blank', 'noopener,noreferrer'),
      });
      items.push({ label: 'Unpublish to draft', icon: EyeOff, onSelect: () => unpublishArticle(article) });
    } else {
      items.push({ label: 'Publish article', icon: Eye, onSelect: () => publishArticle(article) });
    }
    items.push({
      label: 'Delete article',
      icon: Trash2,
      tone: 'danger',
      separatorBefore: true,
      onSelect: () => setDeleteTarget(article),
    });
    return items;
  };

  const tabs: Array<{ value: StatusTab; label: string }> = [
    { value: 'all', label: 'All articles' },
    { value: 'published', label: 'Published' },
    { value: 'draft', label: 'Drafts' },
  ];

  return (
    <>
      <AdminPageHeader
        title="Career Journal"
        description="Write practical career advice for candidates. Only published articles appear on the public site."
        actions={
          <Link to="/admin/articles/new" className="btn btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Write an article
          </Link>
        }
      />

      <div className="card mb-5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <label htmlFor="admin-articles-search" className="sr-only">
              Search articles
            </label>
            <input
              id="admin-articles-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, author, category, or tag"
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2.5">
            <label htmlFor="admin-articles-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="admin-articles-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="select w-full md:w-56"
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              {category && !categories.includes(category) ? <option value={category}>{category}</option> : null}
            </select>
            {hasFilters ? (
              <button type="button" onClick={clearFilters} className="btn btn-ghost btn-sm shrink-0">
                <X className="h-4 w-4" aria-hidden="true" />
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter articles by status">
          {tabs.map((tab) => {
            const active = statusTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusTab(tab.value)}
                aria-pressed={active}
                className={
                  active
                    ? 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900 px-3.5 py-1.5 text-[13px] font-semibold text-white transition-colors'
                    : 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-100 px-3.5 py-1.5 text-[13px] font-semibold text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900'
                }
              >
                {tab.label}
                <span
                  className={
                    active
                      ? 'rounded-full bg-white/15 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white'
                      : 'rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold leading-none text-slate-500'
                  }
                >
                  {counts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {articles.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="No articles yet"
          description="Share practical advice on resumes, interviews, and growing a career. Drafts stay private until you publish them."
          action={
            <Link to="/admin/articles/new" className="btn btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Write your first article
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No articles match your filters"
          description="Try a different keyword, category, or status tab — or clear the filters to see every article."
          action={
            <button type="button" className="btn btn-primary" onClick={clearFilters}>
              Clear filters
            </button>
          }
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-600" aria-live="polite">
            Showing <span className="font-semibold text-slate-900">{filtered.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{articles.length}</span>{' '}
            {articles.length === 1 ? 'article' : 'articles'}
          </p>

          <div className="card overflow-hidden">
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th scope="col" className="table-th">Article</th>
                    <th scope="col" className="table-th">Category</th>
                    <th scope="col" className="table-th">Author</th>
                    <th scope="col" className="table-th">Status</th>
                    <th scope="col" className="table-th">Date</th>
                    <th scope="col" className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((article) => (
                    <tr key={article.id} className="transition-colors hover:bg-slate-50/60">
                      <td className="table-td max-w-[340px]">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200">
                            <ArticleCover article={article} compact className="h-full w-full" />
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/admin/articles/${article.id}/edit`}
                              className="line-clamp-2 font-semibold leading-snug text-slate-950 transition-colors hover:text-brand-strong"
                            >
                              {article.title}
                            </Link>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {readTime(article.content)} min read · updated {timeAgo(article.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td">
                        <span className="badge badge-neutral">{article.category || 'Uncategorised'}</span>
                      </td>
                      <td className="table-td max-w-[160px] truncate">{article.author || '—'}</td>
                      <td className="table-td">
                        <ArticleStatusBadge status={article.status} />
                      </td>
                      <td className="table-td whitespace-nowrap text-sm text-slate-700">{formatDate(article.publishedAt)}</td>
                      <td className="table-td">
                        <div className="flex items-center justify-end gap-1">
                          <Link to={`/admin/articles/${article.id}/edit`} className="btn btn-ghost btn-sm">
                            Edit
                          </Link>
                          <ActionMenu items={menuItems(article)} label={`Actions for ${article.title}`} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((article) => (
                <li key={article.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="h-14 w-[72px] shrink-0 overflow-hidden rounded-xl border border-slate-200">
                      <ArticleCover article={article} compact className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/admin/articles/${article.id}/edit`}
                        className="line-clamp-2 text-sm font-bold leading-snug text-slate-950 hover:text-brand-strong"
                      >
                        {article.title}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {article.category || 'Uncategorised'} · {article.author || 'Unknown author'}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                        <ArticleStatusBadge status={article.status} />
                        <span className="text-xs text-slate-500">
                          {formatDate(article.publishedAt)} · {readTime(article.content)} min read
                        </span>
                      </div>
                    </div>
                    <ActionMenu items={menuItems(article)} label={`Actions for ${article.title}`} triggerClassName="-mr-1.5 -mt-1" />
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Link to={`/admin/articles/${article.id}/edit`} className="btn btn-secondary btn-sm flex-1">
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit article
                    </Link>
                    {article.status === 'published' ? (
                      <Link to={`/articles/${article.slug}`} className="btn btn-ghost btn-sm">
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete “${deleteTarget.title}”?` : 'Delete article?'}
        description={
          <p>
            This permanently removes the article and its public page. Featured or related slots on the Career Journal will be
            refreshed automatically. This action cannot be undone.
          </p>
        }
        confirmLabel="Delete article"
        cancelLabel="Keep article"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
