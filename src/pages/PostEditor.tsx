import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, Plus, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { MarkdownEditor } from '../components/editor/MarkdownEditor';
import { CoverImage } from '../components/post/CoverImage';
import type { Post, TagCount } from '../types';
import { COVER_PRESETS } from '../utils/format';

export function PostEditor() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [suggestedTags, setSuggestedTags] = useState<TagCount[]>([]);
  const [showCoverPresets, setShowCoverPresets] = useState(false);

  const [loading, setLoading] = useState(isEditing);
  const [savingMode, setSavingMode] = useState<'draft' | 'published' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ tags: TagCount[] }>('/tags')
      .then((res) => setSuggestedTags(res.data.tags))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get<{ post: Post }>(`/posts/edit/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!cancelled) {
          const p = res.data.post;
          setTitle(p.title);
          setContent(p.content);
          setExcerpt(p.excerpt);
          setCoverImage(p.coverImage);
          setTags(p.tags);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Unable to load this article for editing.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  function addTag(raw: string) {
    const clean = raw
      .toLowerCase()
      .trim()
      .replace(/^#+/, '')
      .replace(/[^a-z0-9+#.\s-]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 32);
    if (!clean) return;
    if (tags.includes(clean) || tags.length >= 6) return;
    setTags((prev) => [...prev, clean]);
    setTagInput('');
  }

  function handleTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function removeTag(tagToRemove: string) {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  }

  async function submitPost(status: 'draft' | 'published') {
    setError('');

    if (title.trim().length < 3) {
      setError('Please enter an article title (at least 3 characters).');
      return;
    }
    if (content.trim().length < 10) {
      setError('Please write at least 10 characters of Markdown content.');
      return;
    }

    const finalTags = tagInput.trim()
      ? Array.from(
          new Set([
            ...tags,
            tagInput
              .toLowerCase()
              .trim()
              .replace(/^#+/, '')
              .replace(/\s+/g, '-'),
          ])
        ).slice(0, 6)
      : tags;

    setSavingMode(status);
    try {
      const payload = {
        title: title.trim(),
        content,
        excerpt: excerpt.trim(),
        coverImage: coverImage.trim(),
        tags: finalTags,
        status,
      };

      const res = isEditing
        ? await api.put<{ post: Post }>(`/posts/${id}`, payload)
        : await api.post<{ post: Post }>('/posts', payload);

      if (status === 'published') {
        navigate(`/post/${res.data.post.slug}`);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save your article.'));
    } finally {
      setSavingMode(null);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
        <div className="space-y-4">
          <div className="h-8 w-60 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-12 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          <div className="h-[440px] w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900" />
        </div>
      </main>
    );
  }

  const availableSuggestions = suggestedTags.filter((t) => !tags.includes(t.slug)).slice(0, 8);

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </Link>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            /
          </span>
          <h1 className="text-base font-semibold text-slate-900 dark:text-white">
            {isEditing ? 'Edit article' : 'New article'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={savingMode !== null}
            onClick={() => submitPost('draft')}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {savingMode === 'draft' ? 'Saving draft...' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={savingMode !== null}
            onClick={() => submitPost('published')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
          >
            {savingMode === 'published' ? 'Publishing...' : 'Publish'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Article Metadata Fields */}
      <div className="mt-6 space-y-5">
        <div>
          <label htmlFor="post-title" className="sr-only">
            Article title
          </label>
          <input
            id="post-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Article title..."
            maxLength={160}
            className="font-display w-full border-0 border-b border-transparent bg-transparent py-2 text-3xl font-bold tracking-tight text-slate-900 placeholder:text-slate-400 focus:border-slate-200 focus:outline-none sm:text-4xl dark:text-white dark:placeholder:text-slate-600 dark:focus:border-slate-800"
          />
        </div>

        {/* Cover Image & Excerpt Row */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="post-cover-url"
                className="text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Cover image URL (optional)
              </label>
              <button
                type="button"
                onClick={() => setShowCoverPresets((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {showCoverPresets ? 'Hide presets' : 'Choose editorial cover'}
              </button>
            </div>
            <input
              id="post-cover-url"
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://example.com/cover.png or /covers/react-rendering.svg"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="post-excerpt"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Short excerpt (auto-generated if left blank)
            </label>
            <input
              id="post-excerpt"
              type="text"
              maxLength={250}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Concise summary shown in the developer feed..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {showCoverPresets && (
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-900/60">
            {COVER_PRESETS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => {
                  setCoverImage(preset.url);
                  setShowCoverPresets(false);
                }}
                className={`group overflow-hidden rounded-lg border text-left transition-colors ${
                  coverImage === preset.url
                    ? 'border-blue-600 ring-2 ring-blue-600/30'
                    : 'border-slate-200 hover:border-slate-400 dark:border-slate-700'
                }`}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  referrerPolicy="no-referrer"
                  className="aspect-[16/10] w-full object-cover"
                />
                <span className="block truncate bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  {preset.label}
                </span>
              </button>
            ))}
          </div>
        )}

        {coverImage && (
          <div className="max-w-sm">
            <CoverImage src={coverImage} title={title || 'Cover preview'} className="aspect-[16/9]" />
          </div>
        )}

        {/* Tags Input & Existing Tag Suggestions */}
        <div>
          <label
            htmlFor="post-tags-input"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Technology tags (up to 6 — press Enter to add)
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 focus-within:border-blue-600 dark:border-slate-800 dark:bg-slate-900">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800 dark:bg-slate-800 dark:text-slate-200"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="text-slate-400 hover:text-slate-800 dark:hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}

            {tags.length < 6 && (
              <div className="flex flex-1 items-center gap-1 min-w-[140px]">
                <input
                  id="post-tags-input"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder={tags.length === 0 ? 'react, mongodb, nodejs...' : 'Add another tag...'}
                  className="w-full bg-transparent py-0.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
                />
                {tagInput.trim() && (
                  <button
                    type="button"
                    onClick={() => addTag(tagInput)}
                    aria-label="Add tag"
                    className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                )}
              </div>
            )}
          </div>

          {availableSuggestions.length > 0 && tags.length < 6 && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Existing topics:</span>
              {availableSuggestions.map((t) => (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => addTag(t.slug)}
                  className="font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                >
                  +{t.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Split-Pane Markdown Editor */}
        <MarkdownEditor value={content} onChange={setContent} />
      </div>
    </main>
  );
}
