import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import type { TagCount } from '../types';

export function TagsDirectory() {
  const [tags, setTags] = useState<TagCount[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ tags: TagCount[] }>('/tags')
      .then((res) => {
        if (!cancelled) setTags(res.data.tags);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err, 'Could not load tags.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = query.trim()
    ? tags.filter((t) => t.name.toLowerCase().includes(query.trim().toLowerCase()))
    : tags;

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Topics &amp; Tags
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Browse technical articles organized by language, framework, and engineering discipline.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="tag-directory-search" className="sr-only">
            Filter tags
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="tag-directory-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tags..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-8 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      ) : loading ? (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No topics match “{query}”.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tag) => (
            <Link
              key={tag.slug}
              to={`/tag/${encodeURIComponent(tag.slug)}`}
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-600 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-blue-500"
            >
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                  #{tag.name}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Published articles
                </p>
              </div>
              <span className="font-mono-tabular text-lg font-semibold text-slate-700 dark:text-slate-200">
                {tag.postCount}
              </span>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
