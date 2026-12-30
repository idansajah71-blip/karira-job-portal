import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Eye,
  ExternalLink,
  FilePenLine,
  PenLine,
  Save,
  SearchX,
  Send,
  Trash2,
} from 'lucide-react';
import { useDB } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { articleToFormValues, emptyArticleFormValues } from '../../lib/forms';
import {
  hasErrors,
  slugFromTitle,
  validateArticleForm,
  type ArticleFormValues,
} from '../../lib/validation';
import { cn, dateInputToISO, dateInputValue, formatDate, readTime, wordCount } from '../../lib/utils';
import type { Article } from '../../types';
import { ArticleBody } from '../../components/ArticleBody';
import {
  describedBy,
  ErrorSummary,
  Field,
  SegmentedControl,
  Switch,
  TagInput,
  type SegmentedOption,
} from '../../components/ui/Form';
import { ConfirmDialog } from '../../components/ui/Modal';
import { ImagePicker } from '../../components/ui/ImageField';
import { ArticleCover } from '../../components/ui/Media';
import { AdminPageHeader, EmptyState } from '../../components/ui/Misc';
import { useToast } from '../../components/ui/Toast';

const DEFAULT_CATEGORIES = ['Career Advice', 'Workplace', 'Interview Tips', 'Career Growth', 'Industry Insights'];

export function ArticleEditorPage() {
  const { id } = useParams<{ id: string }>();
  return <ArticleEditor key={id ?? 'new'} articleId={id ?? null} />;
}

function ArticleEditor({ articleId }: { articleId: string | null }) {
  const isNew = articleId === null;
  const navigate = useNavigate();
  const toast = useToast();

  const articles = useDB((s) => s.articles);
  const createArticle = useDB((s) => s.createArticle);
  const updateArticle = useDB((s) => s.updateArticle);
  const deleteArticle = useDB((s) => s.deleteArticle);

  const existing = articleId ? articles.find((a) => a.id === articleId) : undefined;
  const missing = Boolean(articleId) && !existing;

  useDocumentTitle(isNew ? 'Write an article' : existing ? `Edit ${existing.title}` : 'Article not found');

  const [values, setValues] = useState<ArticleFormValues>(() =>
    existing ? articleToFormValues(existing) : emptyArticleFormValues(),
  );
  const [baseline, setBaseline] = useState<string>(() => JSON.stringify(values));
  const [slugTouched, setSlugTouched] = useState<boolean>(() => Boolean(existing));
  const [attempted, setAttempted] = useState(false);
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(
    () =>
      Array.from(new Set([...DEFAULT_CATEGORIES, ...articles.map((a) => a.category).filter(Boolean)])).sort((a, b) =>
        a.localeCompare(b),
      ),
    [articles],
  );
  const tagSuggestions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const article of articles) for (const tag of article.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [articles]);

  const errors = useMemo<Record<string, string>>(
    () => (attempted ? validateArticleForm(values, { articles, ignoreId: existing?.id }) : {}),
    [attempted, values, articles, existing?.id],
  );

  const isDirty = JSON.stringify(values) !== baseline;
  const words = wordCount(values.content);

  function update<K extends keyof ArticleFormValues>(key: K, value: ArticleFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  if (missing) {
    return (
      <>
        <AdminPageHeader
          title="Article not found"
          breadcrumb={
            <Link to="/admin/articles" className="link">
              Career Journal
            </Link>
          }
        />
        <EmptyState
          icon={SearchX}
          title="This article no longer exists"
          description="It may have been deleted, or the link is out of date. Head back to the Career Journal to pick another story."
          action={
            <Link to="/admin/articles" className="btn btn-primary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to articles
            </Link>
          }
        />
      </>
    );
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    const nextErrors = validateArticleForm(values, { articles, ignoreId: existing?.id });
    if (hasErrors(nextErrors)) {
      const count = Object.keys(nextErrors).length;
      toast.error(
        'This article isn’t ready to save yet',
        `${count} field${count === 1 ? ' needs' : 's need'} attention. Check the highlighted fields.`,
      );
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (nextErrors.content || nextErrors.excerpt || nextErrors.title) setMode('write');
      return;
    }
    const title = values.title.trim();
    if (existing) {
      updateArticle(existing.id, values);
      setBaseline(JSON.stringify(values));
      toast.success(
        'Article updated',
        values.status === 'published'
          ? `“${title}” was saved and is live in the Career Journal.`
          : `“${title}” was saved as a draft.`,
      );
    } else {
      const created = createArticle(values);
      toast.success(
        values.status === 'published' ? 'Article published' : 'Draft saved',
        values.status === 'published'
          ? `“${title}” is now live in the Career Journal.`
          : `“${title}” was saved as a draft — publish it whenever you’re ready.`,
      );
      navigate(`/admin/articles/${created.id}/edit`, { replace: true });
    }
  };

  const handleDelete = () => {
    if (!existing) return;
    const title = existing.title;
    deleteArticle(existing.id);
    setDeleteOpen(false);
    toast.success('Article deleted', `“${title}” was removed from the Career Journal.`);
    navigate('/admin/articles', { replace: true });
  };

  const statusOptions: SegmentedOption<'published' | 'draft'>[] = [
    { value: 'published', label: 'Published', description: 'Visible in the Career Journal and on the homepage.', icon: Send },
    { value: 'draft', label: 'Draft', description: 'Only visible here until you’re ready to publish.', icon: FilePenLine },
  ];

  const coverPreview: Pick<Article, 'title' | 'category' | 'coverUrl'> = {
    title: values.title.trim() || 'Your article title',
    category: values.category.trim() || 'Career Advice',
    coverUrl: values.coverUrl.trim(),
  };

  return (
    <>
      <AdminPageHeader
        title={isNew ? 'Write an article' : 'Edit article'}
        description={
          isNew
            ? 'Draft practical advice for candidates. You can preview the formatted story before publishing.'
            : 'Update the story, cover, or publishing settings. Changes are live as soon as you save a published article.'
        }
        breadcrumb={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <Link to="/admin/articles" className="link">
              Career Journal
            </Link>
            <span aria-hidden="true">/</span>
            <span className="max-w-[240px] truncate text-slate-600 sm:max-w-md">{isNew ? 'New article' : existing?.title}</span>
          </span>
        }
        actions={
          existing?.status === 'published' ? (
            <a href={`/articles/${existing.slug}`} target="_blank" rel="noreferrer" className="btn btn-secondary">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View public page
            </a>
          ) : null
        }
      />

      <div ref={topRef} className="scroll-mt-24">
        {attempted && hasErrors(errors) ? (
          <div className="mb-5">
            <ErrorSummary errors={errors} title="Please fix these fields before saving" />
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid items-start gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_340px] lg:pb-0"
        >
          <div className="min-w-0 space-y-5">
            <section className="card p-5 sm:p-6" aria-labelledby="article-story-heading">
              <h2 id="article-story-heading" className="text-base font-bold text-slate-950">
                Story details
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">How the article appears in listings, cards, and search.</p>

              <div className="mt-5 space-y-4">
                <Field label="Title" htmlFor="article-title" required error={errors.title}>
                  <input
                    id="article-title"
                    type="text"
                    value={values.title}
                    onChange={(event) => {
                      const title = event.target.value;
                      setValues((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugFromTitle(title) }));
                    }}
                    placeholder="e.g. How to Write a Resume That Passes the 6-Second Scan"
                    className="input"
                    autoComplete="off"
                    aria-required="true"
                    aria-invalid={errors.title ? true : undefined}
                    aria-describedby={describedBy('article-title', errors.title)}
                  />
                </Field>

                <Field
                  label="Slug"
                  htmlFor="article-slug"
                  required
                  error={errors.slug}
                  hint={
                    <>
                      Public link: <span className="font-medium text-slate-600">/articles/{values.slug || 'your-article-slug'}</span>
                    </>
                  }
                >
                  <input
                    id="article-slug"
                    type="text"
                    value={values.slug}
                    onChange={(event) => {
                      setSlugTouched(true);
                      update('slug', event.target.value.toLowerCase().replace(/\s+/g, '-'));
                    }}
                    placeholder="resume-six-second-scan"
                    className="input font-mono text-[13px]"
                    autoComplete="off"
                    spellCheck={false}
                    aria-required="true"
                    aria-invalid={errors.slug ? true : undefined}
                    aria-describedby={describedBy('article-slug', errors.slug, true)}
                  />
                </Field>

                <Field
                  label="Excerpt"
                  htmlFor="article-excerpt"
                  required
                  error={errors.excerpt}
                  hint="A one or two sentence teaser shown on article cards and at the top of the story."
                  labelExtra={`${values.excerpt.trim().length}/280`}
                >
                  <textarea
                    id="article-excerpt"
                    value={values.excerpt}
                    onChange={(event) => update('excerpt', event.target.value)}
                    rows={3}
                    placeholder="What will readers learn?"
                    className="textarea"
                    aria-required="true"
                    aria-invalid={errors.excerpt ? true : undefined}
                    aria-describedby={describedBy('article-excerpt', errors.excerpt, true)}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Category" htmlFor="article-category" required error={errors.category}>
                    <input
                      id="article-category"
                      type="text"
                      list="article-category-options"
                      value={values.category}
                      onChange={(event) => update('category', event.target.value)}
                      placeholder="e.g. Career Advice"
                      className="input"
                      autoComplete="off"
                      aria-required="true"
                      aria-invalid={errors.category ? true : undefined}
                    />
                    <datalist id="article-category-options">
                      {categories.map((category) => (
                        <option key={category} value={category} />
                      ))}
                    </datalist>
                  </Field>
                  <Field label="Author" htmlFor="article-author" required error={errors.author}>
                    <input
                      id="article-author"
                      type="text"
                      value={values.author}
                      onChange={(event) => update('author', event.target.value)}
                      placeholder="e.g. Nadia Putri"
                      className="input"
                      autoComplete="off"
                      aria-required="true"
                      aria-invalid={errors.author ? true : undefined}
                    />
                  </Field>
                  <Field label="Author role" htmlFor="article-author-role" optional error={errors.authorRole}>
                    <input
                      id="article-author-role"
                      type="text"
                      value={values.authorRole}
                      onChange={(event) => update('authorRole', event.target.value)}
                      placeholder="e.g. Career Coach"
                      className="input"
                      autoComplete="off"
                    />
                  </Field>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-medium text-slate-500">Popular categories:</span>
                  {categories.map((category) => {
                    const active = values.category.trim() === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => update('category', category)}
                        aria-pressed={active}
                        className={cn(
                          'rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                          active
                            ? 'bg-brand text-brand-contrast'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900',
                        )}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                <TagInput
                  id="article-tags"
                  label="Tags"
                  optional
                  value={values.tags}
                  onChange={(tags) => update('tags', tags)}
                  suggestions={tagSuggestions}
                  placeholder="e.g. CV, Job Search, Fresh Graduates"
                  hint="Press Enter or comma to add. Tags help readers find related stories."
                />
              </div>
            </section>

            <section className="card p-5 sm:p-6" aria-labelledby="article-content-heading">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 id="article-content-heading" className="text-base font-bold text-slate-950">
                    Content
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {words} {words === 1 ? 'word' : 'words'} · about {readTime(values.content)} min read
                  </p>
                </div>
                <div className="inline-flex self-start rounded-full bg-slate-100 p-1" role="group" aria-label="Editor mode">
                  <button
                    type="button"
                    onClick={() => setMode('write')}
                    aria-pressed={mode === 'write'}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
                      mode === 'write' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900',
                    )}
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('preview')}
                    aria-pressed={mode === 'preview'}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
                      mode === 'preview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900',
                    )}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview
                  </button>
                </div>
              </div>

              <div className="mt-4">
                {mode === 'write' ? (
                  <Field
                    label="Article body"
                    htmlFor="article-content"
                    required
                    error={errors.content}
                    hint={
                      <>
                        Formatting: start a line with <code className="rounded bg-slate-100 px-1 font-mono text-[11px]">## </code>{' '}
                        for a heading, <code className="rounded bg-slate-100 px-1 font-mono text-[11px]">- </code> for bullets,{' '}
                        <code className="rounded bg-slate-100 px-1 font-mono text-[11px]">&gt; </code> for a quote, and wrap
                        words in <code className="rounded bg-slate-100 px-1 font-mono text-[11px]">**</code> for bold.
                      </>
                    }
                  >
                    <textarea
                      id="article-content"
                      value={values.content}
                      onChange={(event) => update('content', event.target.value)}
                      rows={18}
                      placeholder={'## Start with a clear heading\n\nWrite your advice here…\n\n- Use bullet points for quick tips\n- Keep paragraphs short'}
                      className="textarea min-h-[420px] font-sans text-[15px] leading-[1.75]"
                      aria-required="true"
                      aria-invalid={errors.content ? true : undefined}
                      aria-describedby={describedBy('article-content', errors.content, true)}
                    />
                  </Field>
                ) : (
                  <div>
                    <p className="field-label">Formatted preview</p>
                    <div className="min-h-[420px] rounded-[var(--app-radius-control)] border border-slate-200 bg-white p-5 sm:p-7">
                      {values.content.trim() ? (
                        <div className="article-body">
                          <ArticleBody content={values.content} />
                        </div>
                      ) : (
                        <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center">
                          <BookOpen className="h-8 w-8 text-slate-300" aria-hidden="true" />
                          <p className="mt-3 text-sm font-semibold text-slate-800">Nothing to preview yet</p>
                          <p className="mt-1 max-w-xs text-sm text-slate-500">Switch to Write and add some content to see it formatted.</p>
                        </div>
                      )}
                    </div>
                    {errors.content ? (
                      <p className="field-error" role="alert">
                        {errors.content}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="min-w-0 space-y-5 lg:sticky lg:top-24">
            <section className="card p-5" aria-labelledby="article-publish-heading">
              <h2 id="article-publish-heading" className="text-base font-bold text-slate-950">
                Publishing
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">Control visibility and the story’s cover.</p>

              <div className="mt-4">
                <SegmentedControl<'published' | 'draft'>
                  name="article-status"
                  value={values.status}
                  onChange={(status) => update('status', status)}
                  options={statusOptions}
                  ariaLabel="Article status"
                  columns={1}
                />
              </div>

              <div className="mt-4">
                <Field label="Publish date" htmlFor="article-published-at" required error={errors.publishedAt}>
                  <input
                    id="article-published-at"
                    type="date"
                    value={dateInputValue(values.publishedAt)}
                    onChange={(event) => update('publishedAt', dateInputToISO(event.target.value) ?? '')}
                    className="input"
                    aria-required="true"
                    aria-invalid={errors.publishedAt ? true : undefined}
                  />
                </Field>
                {values.publishedAt && !errors.publishedAt ? (
                  <p className="field-hint">Shown on cards as {formatDate(values.publishedAt)}.</p>
                ) : null}
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <Switch
                  checked={values.featured}
                  onChange={(checked) => update('featured', checked)}
                  label="Feature this story"
                  description="Featured published articles are highlighted at the top of the Career Journal and homepage."
                />
              </div>

              <div className="mt-4 space-y-2">
                <button type="submit" className="btn btn-primary w-full">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {isNew ? (values.status === 'published' ? 'Publish article' : 'Save draft') : 'Save changes'}
                </button>
                <Link to="/admin/articles" className="btn btn-secondary w-full">
                  Cancel
                </Link>
                {isDirty ? (
                  <p className="pt-1 text-center text-xs font-medium text-amber-700" role="status">
                    You have unsaved changes
                  </p>
                ) : (
                  <p className="pt-1 text-center text-xs text-slate-400">
                    {existing ? 'No unsaved changes' : 'Nothing saved yet'}
                  </p>
                )}
              </div>
            </section>

            <section className="card p-5" aria-labelledby="article-cover-heading">
              <h2 id="article-cover-heading" className="text-base font-bold text-slate-950">
                Cover image
              </h2>
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                <ArticleCover article={coverPreview} className="aspect-[16/9] w-full" />
              </div>
              <div className="mt-4">
                <Field
                  label="Cover image"
                  htmlFor="article-cover-url"
                  optional
                  error={errors.coverUrl}
                  hint="Upload an image, paste a full https:// URL, or leave empty to use a generated illustration based on the category."
                >
                  <ImagePicker
                    id="article-cover-file"
                    value={values.coverUrl}
                    onChange={(next) => update('coverUrl', next)}
                    maxDimension={1200}
                    previewClassName="h-14 w-24"
                    hint="PNG, JPG, WEBP, or SVG · up to 2 MB · resized to 1200px automatically"
                  />
                  <input
                    id="article-cover-url"
                    type="url"
                    value={values.coverUrl}
                    onChange={(event) => update('coverUrl', event.target.value)}
                    placeholder="https://example.com/cover.jpg"
                    className="input mt-2"
                    autoComplete="off"
                    aria-invalid={errors.coverUrl ? true : undefined}
                    aria-describedby={describedBy('article-cover-url', errors.coverUrl, true)}
                  />
                </Field>
              </div>
            </section>

            {existing ? (
              <section className="card border-rose-200/70 p-5" aria-labelledby="article-danger-heading">
                <h2 id="article-danger-heading" className="text-sm font-bold text-slate-950">
                  Danger zone
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Deleting removes the article and its public page permanently. Unpublish it instead if you may want to share it
                  again later.
                </p>
                <button type="button" className="btn btn-danger-soft btn-sm mt-3 w-full" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete this article
                </button>
              </section>
            ) : null}
          </aside>

          {/* Mobile sticky save bar */}
          <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex items-center gap-2.5 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_-18px_rgba(15,23,42,0.35)] backdrop-blur lg:hidden">
            <Link to="/admin/articles" className="btn btn-secondary flex-1">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary flex-[1.4]">
              <Save className="h-4 w-4" aria-hidden="true" />
              {values.status === 'published' ? 'Save & publish' : 'Save draft'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title={existing ? `Delete “${existing.title}”?` : 'Delete article?'}
        description={
          <p>
            This permanently removes the article and its public page. It will disappear from the Career Journal, homepage, and
            related stories. This action cannot be undone.
          </p>
        }
        confirmLabel="Delete article"
        cancelLabel="Keep article"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </>
  );
}
