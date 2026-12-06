import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { PostCard } from '../components/post/PostCard';
import { PostCardSkeleton } from '../components/post/PostCardSkeleton';
import type { PaginatedPostsResponse, Post, TagCount } from '../types';

const PAGE_SIZE = 6;

export function Feed() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTag = searchParams.get('tag') || '';
  const urlSearch = searchParams.get('search') || '';
  const currentPage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasMore: false,
  });
  const [tags, setTags] = useState<TagCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Keep input synchronized if URL changes externally
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // 300ms debounced search synced to URL query parameters
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;

    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set('search', trimmed);
      } else {
        next.delete('search');
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput, urlSearch, searchParams, setSearchParams]);

  // Fetch available tags once
  useEffect(() => {
    let cancelled = false;
    api
      .get<{ tags: TagCount[] }>('/tags')
      .then((res) => {
        if (!cancelled) setTags(res.data.tags);
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch published posts whenever tag, search, or page changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get<PaginatedPostsResponse>('/posts', {
        params: {
          ...(activeTag ? { tag: activeTag } : {}),
          ...(urlSearch ? { search: urlSearch } : {}),
          page: currentPage,
          limit: PAGE_SIZE,
        },
      })
      .then((res) => {
        if (!cancelled) {
          setPosts(res.data.posts);
          setPagination(res.data.pagination);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Could not load articles.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTag, urlSearch, currentPage]);

  function handleTagFilter(tag: string) {
    const next = new URLSearchParams(searchParams);
    if (tag && tag !== activeTag) {
      next.set('tag', tag);
    } else {
      next.delete('tag');
    }
    next.delete('page');
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchInput('');
    setSearchParams({});
  }

  function goToPage(page: number) {
    const next = new URLSearchParams(searchParams);
    if (page <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(page));
    }
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const showFeatured = !activeTag && !urlSearch && currentPage === 1 && posts.length > 0;
  const featuredPost = showFeatured ? posts[0] : null;
  const listPosts = showFeatured ? posts.slice(1) : posts;

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Header + Search */}
      <section className="border-b border-slate-200 pb-8 dark:border-slate-800">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Engineering stories, written in Markdown.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Deep technical guides, architecture notes, and practical code walkthroughs published
              by developers across the stack.
            </p>
          </div>

          <div className="w-full lg:w-96">
            <label htmlFor="feed-search" className="sr-only">
              Search articles by title, content, or tag
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="feed-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search articles, MongoDB, React..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:bg-slate-950"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Tag Filter Controls */}
        {tags.length > 0 && (
          <div className="mt-6 flex items-center justify-between gap-4">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter feed by topic"
            >
              <button
                type="button"
                onClick={() => handleTagFilter('')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  !activeTag
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                All topics
              </button>
              {tags.slice(0, 8).map((tag) => (
                <button
                  key={tag.slug}
                  type="button"
                  onClick={() => handleTagFilter(tag.slug)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    activeTag === tag.slug
                      ? 'bg-slate-900 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  #{tag.name}
                </button>
              ))}
            </div>

            <Link
              to="/tags"
              className="hidden items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 sm:inline-flex dark:text-blue-400"
            >
              All tags
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      {/* Active Filter Summary */}
      {(activeTag || urlSearch) && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400">
          <p>
            Showing <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">{pagination.total}</span>{' '}
            {pagination.total === 1 ? 'article' : 'articles'}
            {activeTag ? (
              <>
                {' '}
                tagged <span className="font-semibold text-slate-900 dark:text-white">#{activeTag}</span>
              </>
            ) : null}
            {urlSearch ? (
              <>
                {' '}
                matching <span className="font-semibold text-slate-900 dark:text-white">“{urlSearch}”</span>
              </>
            ) : null}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            Reset filters
          </button>
        </div>
      )}

      {/* Feed Content */}
      <section className="mt-8" aria-label="Published articles">
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </div>
        ) : loading ? (
          <div>
            <PostCardSkeleton />
            <PostCardSkeleton />
            <PostCardSkeleton />
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900/50">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              No published articles match your filters
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Try a broader search term, switch topics, or publish the first guide on this subject.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              {(activeTag || urlSearch) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Clear filters
                </button>
              )}
              <Link
                to="/editor/new"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Write an article
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {featuredPost && (
              <PostCard post={featuredPost} featured onTagSelect={handleTagFilter} />
            )}
            <div className="max-w-4xl">
              {listPosts.map((post) => (
                <PostCard key={post.id} post={post} onTagSelect={handleTagFilter} />
              ))}
            </div>
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.totalPages > 1 && (
          <nav
            aria-label="Feed pagination"
            className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6 dark:border-slate-800"
          >
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>

            <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={!pagination.hasMore}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>
    </main>
  );
}
