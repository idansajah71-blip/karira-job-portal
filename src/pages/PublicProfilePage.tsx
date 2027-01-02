import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Globe, MapPin, UserRound } from 'lucide-react';
import { useDB } from '../lib/store';
import { ROLE_LABELS, useCurrentUser } from '../lib/auth';
import { useDocumentTitle } from '../lib/hooks';
import { bannerTemplateCss } from '../lib/utils';
import { UserAvatar } from '../components/UserMenu';

/** Public profile + portfolio — anyone can view it via /u/:id. */
export function PublicProfilePage() {
  const { id } = useParams();
  const user = useDB((s) => (id ? (s.users.find((u) => u.id === id) ?? null) : null));
  const me = useCurrentUser();
  const [bannerFailed, setBannerFailed] = useState('');
  useDocumentTitle(user ? `${user.name} · Karira` : 'Profile not found · Karira');

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 py-16 text-center sm:px-6">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
          <UserRound className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-bold text-slate-950">Profile not found</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
          This member may have removed their account, or the link is incorrect.
        </p>
        <Link to="/" className="btn btn-primary mt-6">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to homepage
        </Link>
      </div>
    );
  }

  const isMe = me?.id === user.id;
  const { profile } = user;
  const bannerUrl = profile.bannerUrl?.trim() ?? '';

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-6">
      <Link to="/jobs" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to jobs
      </Link>

      {/* Header card — avatar sits on top of the cover banner */}
      <div className="card overflow-hidden">
        <div className="relative h-32 w-full sm:h-40">
          <div className="absolute inset-0" style={{ background: bannerTemplateCss(profile.bannerTemplate) }} aria-hidden="true" />
          {bannerUrl && bannerFailed !== bannerUrl ? (
            <img
              src={bannerUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              onError={() => setBannerFailed(bannerUrl)}
            />
          ) : null}
          <span className="absolute bottom-3 left-5 rounded-full ring-4 ring-white sm:bottom-4 sm:left-6">
            <UserAvatar user={user} className="h-20 w-20 text-xl shadow-lg sm:h-24 sm:w-24" />
          </span>
        </div>
        <div className="px-5 pb-5 pt-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="break-words text-2xl font-bold tracking-tight text-slate-950">{user.name}</h1>
                <span className="badge badge-brand">{ROLE_LABELS[user.role]}</span>
                {isMe ? <span className="badge badge-neutral">This is you</span> : null}
              </div>
              {profile.headline ? <p className="mt-1 text-sm font-semibold text-slate-600">{profile.headline}</p> : null}
            </div>
            {isMe ? (
              <Link to="/profile" className="btn btn-secondary w-full shrink-0 justify-center sm:w-auto">
                Edit profile
              </Link>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-500">
            {profile.location ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {profile.location}
              </span>
            ) : null}
            {profile.website ? (
              <a
                href={profile.website}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 font-semibold text-brand transition-colors hover:text-slate-950"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
                {profile.website.replace(/^https?:\/\//, '')}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
            <span>Joined {new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>
          </div>
        </div>
      </div>

      {/* Bio + skills */}
      {profile.bio || profile.skills.length > 0 ? (
        <div className="card mt-6 p-5 sm:p-6">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">About</h2>
          {profile.bio ? <p className="mt-3 leading-relaxed text-slate-700">{profile.bio}</p> : null}
          {profile.skills.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <span key={skill} className="badge badge-neutral">
                  {skill}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Portfolio */}
      <div className="mt-6">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-950">Portfolio</h2>
          <p className="text-xs text-slate-500">
            {user.portfolio.length} {user.portfolio.length === 1 ? 'project' : 'projects'}
          </p>
        </div>

        {user.portfolio.length === 0 ? (
          <div className="card px-5 py-10 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <UserRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 font-semibold text-slate-900">Nothing shared yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
              {isMe
                ? 'Add projects from your profile page to show recruiters what you can do.'
                : 'This member hasn’t added any portfolio projects yet.'}
            </p>
            {isMe ? (
              <Link to="/profile" className="btn btn-primary mt-4">
                Add a project
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {user.portfolio.map((item) => (
              <article key={item.id} className="card flex flex-col overflow-hidden">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt="" className="h-40 w-full object-cover" />
                ) : (
                  <div
                    className="flex h-40 w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400"
                    aria-hidden="true"
                  >
                    Project
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-slate-950">{item.title}</h3>
                    {item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        Open <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                  {item.description ? (
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.description}</p>
                  ) : null}
                  {item.tags.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span key={tag} className="badge badge-neutral">
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
