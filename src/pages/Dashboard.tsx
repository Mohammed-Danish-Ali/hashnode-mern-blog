import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, ExternalLink, PenSquare, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { useAuth } from '../hooks/useAuth';
import type { Post } from '../types';
import { formatPublishDate } from '../utils/format';

type TabFilter = 'all' | 'published' | 'draft';

export function Dashboard() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [activeTab, setActiveTab] = useState<TabFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get<{ posts: Post[] }>('/posts/mine')
      .then((res) => {
        if (!cancelled) setPosts(res.data.posts);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err, 'Could not load your articles.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const publishedCount = posts.filter((p) => p.status === 'published').length;
  const draftCount = posts.filter((p) => p.status === 'draft').length;
  const totalMinutes = posts.reduce((acc, p) => acc + (p.readingTime || 1), 0);

  const visiblePosts =
    activeTab === 'all' ? posts : posts.filter((p) => p.status === activeTab);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/posts/${pendingDelete.id}`);
      setPosts((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the article.'));
    } finally {
      setDeleting(false);
    }
  }

  async function handleToggleStatus(post: Post) {
    setTogglingId(post.id);
    setError('');
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      const res = await api.put<{ post: Post }>(`/posts/${post.id}`, {
        title: post.title,
        content: post.content,
        excerpt: post.excerpt,
        coverImage: post.coverImage,
        tags: post.tags,
        status: nextStatus,
      });
      setPosts((prev) => prev.map((item) => (item.id === post.id ? res.data.post : item)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update article status.'));
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Publishing Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Manage drafts and published articles for{' '}
            <Link
              to={`/@${user?.username || ''}`}
              className="font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              @{user?.username}
            </Link>
            .
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/settings"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Edit profile
          </Link>
          <Link
            to="/editor/new"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            <PenSquare className="h-4 w-4" aria-hidden="true" />
            New article
          </Link>
        </div>
      </header>

      {/* Clean Tabular Summary Row */}
      <section
        aria-label="Publishing summary"
        className="mt-8 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60"
      >
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Published</p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-white">
            {publishedCount}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Drafts</p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-white">
            {draftCount}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total reading time
          </p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-white">
            {totalMinutes} min
          </p>
        </div>
      </section>

      {/* Segmented Filter Tabs */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex items-center rounded-lg bg-slate-100 p-1 dark:bg-slate-900"
          role="tablist"
          aria-label="Filter your articles by status"
        >
          {(
            [
              { id: 'all', label: `All (${posts.length})` },
              { id: 'published', label: `Published (${publishedCount})` },
              { id: 'draft', label: `Drafts (${draftCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium tabular-nums whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Articles List */}
      <section className="mt-6">
        {loading ? (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between p-5">
                <div className="space-y-2">
                  <div className="h-5 w-72 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3.5 w-48 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
                <div className="h-8 w-28 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900/50">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {activeTab === 'draft'
                ? 'No drafts saved yet'
                : activeTab === 'published'
                  ? 'No published articles yet'
                  : 'Start your first technical article'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Write in Markdown with live syntax highlighting, save privately as a draft, or
              publish directly to the developer feed.
            </p>
            <Link
              to="/editor/new"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <PenSquare className="h-4 w-4" aria-hidden="true" />
              Write article
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
            {visiblePosts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center dark:hover:bg-slate-800/30"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      className={`font-semibold ${
                        post.status === 'published'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {post.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Updated {formatPublishDate(post.updatedAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{post.readingTime} min read</span>
                  </div>

                  <h2 className="mt-1.5 truncate font-display text-lg font-semibold text-slate-900 dark:text-white">
                    <Link
                      to={`/editor/${post.id}`}
                      className="hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  {post.tags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      {post.tags.map((t) => (
                        <span key={t}>#{t}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/post/${post.slug}`}
                    aria-label={`View '${post.title}'`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    View
                  </Link>

                  <Link
                    to={`/editor/${post.id}`}
                    aria-label={`Edit '${post.title}'`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Link>

                  <button
                    type="button"
                    disabled={togglingId === post.id}
                    onClick={() => handleToggleStatus(post)}
                    aria-label={`${post.status === 'published' ? 'Unpublish' : 'Publish'} '${post.title}'`}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:border-slate-700 dark:text-blue-400 dark:hover:bg-blue-950/40"
                  >
                    {togglingId === post.id
                      ? 'Saving...'
                      : post.status === 'published'
                        ? 'Unpublish'
                        : 'Publish'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingDelete(post)}
                    aria-label={`Delete '${post.title}'`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete article?"
        description={`“${pendingDelete?.title || ''}” will be permanently removed. This action cannot be undone.`}
        confirmLabel="Delete article"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  );
}
