import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { Avatar } from '../components/post/Avatar';
import { useAuth } from '../hooks/useAuth';
import type { AuthUser } from '../types';
import { AVATAR_PRESETS } from '../utils/format';

export function ProfileSettings() {
  const { user, updateLocalUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [github, setGithub] = useState(user?.socialLinks.github || '');
  const [twitter, setTwitter] = useState(user?.socialLinks.twitter || '');
  const [linkedin, setLinkedin] = useState(user?.socialLinks.linkedin || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaved(false);

    if (name.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put<{ user: AuthUser }>('/users/profile', {
        name: name.trim(),
        username: username.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        socialLinks: {
          github: github.trim(),
          twitter: twitter.trim(),
          linkedin: linkedin.trim(),
        },
      });
      updateLocalUser(res.data.user);
      setSaved(true);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update your profile.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <header className="flex items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Profile Settings
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Update how your public author card and profile appear to readers.
          </p>
        </div>

        {user && (
          <Link
            to={`/@${user.username}`}
            className="text-sm font-medium text-blue-600 hover:underline whitespace-nowrap dark:text-blue-400"
          >
            View public profile
          </Link>
        )}
      </header>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {saved && (
        <div
          role="status"
          className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Profile updated successfully.
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar src={avatarUrl} name={name || user?.name || 'Developer'} size="lg" />
          <div className="flex-1">
            <label
              htmlFor="settings-avatar"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Avatar URL
            </label>
            <input
              id="settings-avatar"
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Quick avatars:</span>
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setAvatarUrl(preset.url)}
                  className="font-medium text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Display name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="settings-username"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Username
            </label>
            <div className="relative mt-1.5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
              >
                @
              </span>
              <input
                id="settings-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-8 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="settings-bio"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Short bio
            </label>
            <span className="font-mono-tabular text-xs text-slate-400">{bio.length}/240</span>
          </div>
          <textarea
            id="settings-bio"
            rows={3}
            maxLength={240}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your engineering focus, favorite stack, or what you write about..."
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <fieldset className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
          <legend className="text-sm font-semibold text-slate-900 dark:text-white">
            Developer links
          </legend>

          <div>
            <label
              htmlFor="settings-github"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              GitHub URL
            </label>
            <input
              id="settings-github"
              type="url"
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              placeholder="https://github.com/username"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="settings-twitter"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              X / Twitter URL
            </label>
            <input
              id="settings-twitter"
              type="url"
              value={twitter}
              onChange={(e) => setTwitter(e.target.value)}
              placeholder="https://x.com/username"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="settings-linkedin"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              LinkedIn URL
            </label>
            <input
              id="settings-linkedin"
              type="url"
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </fieldset>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? 'Saving changes...' : 'Save profile'}
          </button>
        </div>
      </form>
    </main>
  );
}
