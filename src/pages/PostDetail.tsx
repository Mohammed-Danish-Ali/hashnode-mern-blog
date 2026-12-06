import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3 } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { MarkdownPreview } from '../components/editor/MarkdownPreview';
import { Avatar } from '../components/post/Avatar';
import { CoverImage } from '../components/post/CoverImage';
import { TagLink } from '../components/post/TagLink';
import { useAuth } from '../hooks/useAuth';
import type { Post } from '../types';
import { formatPublishDate } from '../utils/format';

export function PostDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get<{ post: Post }>(`/posts/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!cancelled) {
          setPost(res.data.post);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Article could not be found.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6" aria-busy="true">
        <div className="space-y-4">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-10 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-6 aspect-[16/9] w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="mt-8 space-y-3">
            <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !post) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Article not found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {error || 'This article may have been moved, unpublished, or removed.'}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to feed
        </Link>
      </main>
    );
  }

  const isOwner = Boolean(user && user.id === post.author.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to feed
        </Link>

        {isOwner && (
          <Link
            to={`/editor/${post.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit article
          </Link>
        )}
      </div>

      {post.status === 'draft' && (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Private draft preview</strong> — Only you can view this article until you publish it.
        </div>
      )}

      <article className="mt-8">
        <header>
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {post.title}
          </h1>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <Link to={`/@${post.author.username}`}>
                <Avatar src={post.author.avatarUrl} name={post.author.name} size="md" />
              </Link>
              <div>
                <Link
                  to={`/@${post.author.username}`}
                  className="text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                >
                  {post.author.name}
                </Link>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>@{post.author.username}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={post.createdAt} className="tabular-nums">
                    {formatPublishDate(post.createdAt)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{post.readingTime} min read</span>
                </div>
              </div>
            </div>

            {post.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                {post.tags.map((tag) => (
                  <TagLink key={tag} tag={tag} />
                ))}
              </div>
            )}
          </div>
        </header>

        {post.coverImage && (
          <div className="mt-8">
            <CoverImage src={post.coverImage} title={post.title} className="aspect-[16/9] w-full" />
          </div>
        )}

        <div className="mt-10 max-w-[68ch]">
          <MarkdownPreview content={post.content} />
        </div>

        {/* Author Bio Footer */}
        <section
          aria-label="About the author"
          className="mt-14 border-t border-slate-200 pt-8 dark:border-slate-800"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <Link to={`/@${post.author.username}`} className="shrink-0">
                <Avatar src={post.author.avatarUrl} name={post.author.name} size="md" />
              </Link>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Written by</p>
                <Link
                  to={`/@${post.author.username}`}
                  className="mt-0.5 block font-display text-lg font-bold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                >
                  {post.author.name}
                </Link>
                {post.author.bio && (
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {post.author.bio}
                  </p>
                )}
              </div>
            </div>

            <Link
              to={`/@${post.author.username}`}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 self-start dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              View profile
            </Link>
          </div>
        </section>
      </article>
    </main>
  );
}
