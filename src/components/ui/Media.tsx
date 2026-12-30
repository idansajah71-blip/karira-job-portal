import { useEffect, useId, useRef, useState } from 'react';
import { useDB } from '../../lib/store';
import { cn, contrastText, darken, initials, mixHex } from '../../lib/utils';
import { articleCoverTheme } from '../../lib/visuals';
import type { Article, Company } from '../../types';

/* -------------------------------------------------------------------------- */
/*  Shared: track when an <img> finishes decoding so a shimmer can show        */
/* -------------------------------------------------------------------------- */

export function useImageLoaded(src: string) {
  const ref = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
    const el = ref.current;
    // Cached images may already be complete before React attaches onLoad.
    if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
  }, [src]);

  return { loaded, ref, onLoad: () => setLoaded(true) };
}

/* -------------------------------------------------------------------------- */
/*  Brand logo                                                                */
/* -------------------------------------------------------------------------- */

export function Logo({
  variant = 'dark',
  className,
  markOnly = false,
}: {
  variant?: 'dark' | 'light';
  className?: string;
  markOnly?: boolean;
}) {
  const brandName = useDB((s) => s.appearance.brandName) || 'Karira';
  const logoUrl = (useDB((s) => s.appearance.logoUrl) ?? '').trim();
  const [failed, setFailed] = useState(false);
  const image = useImageLoaded(logoUrl);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  const showImage = Boolean(logoUrl) && !failed;

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-[calc(var(--app-radius-control)+1px)] shadow-[0_4px_12px_-4px_color-mix(in_srgb,var(--brand)_60%,transparent)]"
        style={{ background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-strong) 100%)' }}
        aria-hidden="true"
      >
        {showImage ? (
          <>
            {!image.loaded ? <span className="img-shimmer absolute inset-0" aria-hidden="true" /> : null}
            <img
              ref={image.ref}
              src={logoUrl}
              alt=""
              className={cn(
                'relative h-full w-full object-cover transition-opacity duration-300',
                image.loaded ? 'opacity-100' : 'opacity-0',
              )}
              onLoad={image.onLoad}
              onError={() => setFailed(true)}
            />
          </>
        ) : (
          <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" style={{ color: 'var(--brand-contrast)' }}>
            <path d="M6.5 19V5" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" />
            <path d="M17.8 5.6 9.6 12l8.2 6.4" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18.4" cy="5.2" r="2" fill="var(--accent)" />
          </svg>
        )}
      </span>
      {!markOnly ? (
        <span
          className={cn(
            'max-w-[190px] truncate font-display text-[1.3rem] font-extrabold leading-none tracking-tight',
            variant === 'light' ? 'text-white' : 'text-slate-950',
          )}
        >
          {brandName}
        </span>
      ) : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Company logo with graceful monogram fallback                              */
/* -------------------------------------------------------------------------- */

const COMPANY_LOGO_SIZES = {
  sm: { box: 'h-9 w-9 text-[11px]', icon: 'h-4 w-4' },
  md: { box: 'h-11 w-11 text-[13px]', icon: 'h-5 w-5' },
  lg: { box: 'h-14 w-14 text-base', icon: 'h-6 w-6' },
  xl: { box: 'h-20 w-20 text-2xl', icon: 'h-9 w-9' },
} as const;

export type CompanyLogoSize = keyof typeof COMPANY_LOGO_SIZES;

export function CompanyLogo({
  company,
  size = 'md',
  className,
}: {
  company: Pick<Company, 'name' | 'brandColor' | 'logoUrl'>;
  size?: CompanyLogoSize;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const logoUrl = company.logoUrl?.trim() ?? '';
  const image = useImageLoaded(logoUrl);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  const color = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(company.brandColor ?? '') ? company.brandColor : '#475569';
  const dims = COMPANY_LOGO_SIZES[size];
  const showImage = Boolean(logoUrl) && !failed;

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.06)]',
        dims.box,
        className,
      )}
      style={{
        background: `linear-gradient(135deg, ${mixHex(color, '#ffffff', 0.88)} 0%, ${mixHex(color, '#ffffff', 0.72)} 100%)`,
        borderRadius: 'calc(var(--app-radius-control) + 4px)',
      }}
    >
      {showImage ? (
        <>
          {!image.loaded ? <span className="img-shimmer absolute inset-0" aria-hidden="true" /> : null}
          <img
            ref={image.ref}
            src={logoUrl}
            alt={`${company.name} logo`}
            className={cn(
              'relative h-full w-full object-cover transition-opacity duration-300',
              image.loaded ? 'opacity-100' : 'opacity-0',
            )}
            loading="lazy"
            onLoad={image.onLoad}
            onError={() => setFailed(true)}
          />
        </>
      ) : (
        <span
          className={cn('grid h-full w-full place-items-center font-display font-extrabold tracking-tight', dims.box.split(' ').slice(2).join(' '))}
          style={{
            background: `linear-gradient(135deg, ${color} 0%, ${darken(color, 0.24)} 100%)`,
            color: contrastText(color),
          }}
          role="img"
          aria-label={`${company.name} logo`}
        >
          {initials(company.name)}
        </span>
      )}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Article cover with generated gradient fallback                            */
/* -------------------------------------------------------------------------- */

export function ArticleCover({
  article,
  className,
  compact = false,
  showText = true,
}: {
  article: Pick<Article, 'title' | 'category' | 'coverUrl'>;
  className?: string;
  compact?: boolean;
  showText?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const patternId = `cover-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const coverUrl = article.coverUrl?.trim() ?? '';
  const image = useImageLoaded(coverUrl);

  useEffect(() => {
    setFailed(false);
  }, [coverUrl]);

  const showImage = Boolean(coverUrl) && !failed;
  const theme = articleCoverTheme(article.category || 'Career Advice');
  const Icon = theme.icon;

  if (showImage) {
    return (
      <div className={cn('relative overflow-hidden bg-slate-100', className)}>
        {!image.loaded ? <span className="img-shimmer absolute inset-0" aria-hidden="true" /> : null}
        <img
          ref={image.ref}
          src={coverUrl}
          alt=""
          className={cn(
            'relative h-full w-full object-cover transition-opacity duration-300',
            image.loaded ? 'opacity-100' : 'opacity-0',
          )}
          loading="lazy"
          onLoad={image.onLoad}
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn('relative isolate overflow-hidden', className)}
      style={{ background: `linear-gradient(135deg, ${theme.from} 0%, ${theme.to} 100%)` }}
      role="img"
      aria-label={`${article.category || 'Article'} cover illustration`}
    >
      <svg className="absolute inset-0 h-full w-full opacity-30" aria-hidden="true">
        <defs>
          <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.3" fill="#ffffff" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <span
        className="absolute -right-10 -top-12 h-44 w-44 rounded-full opacity-40 blur-2xl"
        style={{ background: theme.accent }}
        aria-hidden="true"
      />
      <span
        className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full border-[18px] border-white/10"
        aria-hidden="true"
      />
      <div
        className={cn(
          'relative z-10 flex h-full w-full',
          compact || !showText ? 'items-center justify-center p-2' : 'items-end gap-3 p-5 sm:p-6',
        )}
      >
        <span
          className={cn(
            'grid shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/15 text-white backdrop-blur-sm',
            compact ? 'h-9 w-9 rounded-xl' : !showText ? 'h-16 w-16' : 'h-11 w-11',
          )}
        >
          <Icon className={compact ? 'h-[18px] w-[18px]' : !showText ? 'h-8 w-8' : 'h-5 w-5'} aria-hidden="true" />
        </span>
        {!compact && showText ? (
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80">
              {article.category || 'Career Journal'}
            </p>
            <p className="mt-0.5 line-clamp-2 font-display text-base font-bold leading-snug text-white">
              {article.title}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
