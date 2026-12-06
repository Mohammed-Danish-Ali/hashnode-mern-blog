import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Github, Linkedin, Settings, Twitter } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { Avatar } from '../components/post/Avatar';
import { PostCard } from '../components/post/PostCard';
import { PostCardSkeleton } from '../components/post/PostCardSkeleton';
import { useAuth } from '../hooks/useAuth';
import type { Post, PublicUser } from '../types';
import { formatPublishDate } from '../utils/format';

interface ProfileProps {
  usernameOverride?: string;
}

export function Profile({ usernameOverride }: ProfileProps) {
  const params = useParams<{ identifier?: string }>();
  const identifier = usernameOverride || params.identifier || '';
  const { user: currentUser } = useAuth();

  const [author, setAuthor] = useState<PublicUser | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!identifier) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get<{ user: PublicUser; posts: Post[] }>(`/users/${encodeURIComponent(identifier)}`)
      .then((res) => {
        if (!cancelled) {
          setAuthor(res.data.user);
          setPosts(res.data.posts);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Author profile could not be found.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [identifier]);

  if (loading) {
    return (
      <main className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
        <div className="flex items-center gap-5 border-b border-slate-200 pb-8 dark:border-slate-800">
          <div className="h-20 w-20 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-2.5">
            <div className="h-7 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-72 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
        <div className="mt-6 max-w-4xl">
          <PostCardSkeleton />
        </div>
      </main>
    );
  }

  if (error || !author) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Author not found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {error || 'We could not locate a developer profile with that handle.'}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Back to feed
        </Link>
      </main>
    );
  }

  const isOwnProfile = Boolean(currentUser && currentUser.id === author.id);

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-10 sm:flex-row sm:items-start dark:border-slate-800">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <Avatar src={author.avatarUrl} name={author.name} size="lg" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {author.name}
            </h1>
            <p className="mt-1 font-mono text-sm text-slate-500 dark:text-slate-400">
              @{author.username}
            </p>

            {author.bio && (
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                {author.bio}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Joined {formatPublishDate(author.createdAt)}
              </span>

              {author.socialLinks.github && (
                <a
                  href={author.socialLinks.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  GitHub
                </a>
              )}

              {author.socialLinks.twitter && (
                <a
                  href={author.socialLinks.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                >
                  <Twitter className="h-3.5 w-3.5" aria-hidden="true" />
                  X / Twitter
                </a>
              )}

              {author.socialLinks.linkedin && (
                <a
                  href={author.socialLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                >
                  <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                  LinkedIn
                </a>
              )}
            </div>
          </div>
        </div>

        {isOwnProfile && (
          <Link
            to="/settings"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap self-start dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            Edit profile
          </Link>
        )}
      </header>

      <section className="mt-8 max-w-4xl">
        <div className="flex items-center justify-between pb-2">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Published Articles{' '}
            <span className="font-mono-tabular text-sm font-normal text-slate-500 dark:text-slate-400">
              ({posts.length})
            </span>
          </h2>
        </div>

        {posts.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900/50">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {author.name} hasn’t published any articles yet.
            </p>
          </div>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </section>
    </main>
  );
}
