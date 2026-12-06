import crypto from 'node:crypto';

export interface SocialLinks {
  github: string;
  twitter: string;
  linkedin: string;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9_-]{1,28}[a-z0-9])?$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isPlainString(value: unknown): value is string {
  return typeof value === 'string';
}

export function calculateReadingTime(markdown: string): number {
  if (!markdown || typeof markdown !== 'string') {
    return 1;
  }
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[a-zA-Z0-9_-]*\n?/g, ' '))
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ')
    .trim();

  if (!stripped) {
    return 1;
  }

  const wordCount = stripped.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export function generateBaseSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 72)
    .replace(/^-+|-+$/g, '');

  return cleaned || 'untitled-post';
}

export function ensureUniqueSlug(
  baseSlug: string,
  exists: (candidate: string) => boolean,
  suffixGenerator: () => string = () => crypto.randomBytes(3).toString('hex')
): string {
  const normalized = generateBaseSlug(baseSlug);
  if (!exists(normalized)) {
    return normalized;
  }

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = `${normalized}-${suffixGenerator()}`;
    if (!exists(candidate)) {
      return candidate;
    }
  }

  return `${normalized}-${Date.now().toString(36)}`;
}

export function generateExcerpt(markdown: string, maxLength = 220): string {
  const withoutHeadings = markdown.replace(/^#{1,6}\s+.*$/gm, '');
  const source = withoutHeadings.trim() ? withoutHeadings : markdown.replace(/^#{1,6}\s+/gm, '');
  const plain = source
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) {
    return plain;
  }

  const sliced = plain.slice(0, maxLength).trimEnd();
  const lastSpace = sliced.lastIndexOf(' ');
  const cutoff = lastSpace > maxLength * 0.65 ? sliced.slice(0, lastSpace) : sliced;
  return `${cutoff}...`;
}

export function normalizeTagSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/^#+/, '')
    .replace(/[^a-z0-9+#.\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export function normalizeTags(input: unknown): string[] {
  const rawList: string[] = [];

  if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === 'string') {
        rawList.push(item);
      }
    }
  } else if (typeof input === 'string') {
    rawList.push(...input.split(','));
  }

  const unique: string[] = [];
  const seen = new Set<string>();

  for (const raw of rawList) {
    const tag = normalizeTagSlug(raw);
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      unique.push(tag);
      if (unique.length >= 6) {
        break;
      }
    }
  }

  return unique;
}

export function sanitizeUrl(raw: unknown, allowLocalPath = true): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }

  if (allowLocalPath && /^\/(?:covers|avatars|assets)\/[a-zA-Z0-9/_.-]+$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function deriveUsernameFromName(name: string, email: string): string {
  const source = name.trim() || email.split('@')[0] || 'developer';
  const cleaned = source
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '')
    .slice(0, 24);
  return cleaned.length >= 3 ? cleaned : `dev${cleaned || 'user'}`;
}

export function validateRegistrationInput(body: Record<string, unknown>): ValidationResult<{
  name: string;
  username: string;
  email: string;
  password: string;
}> {
  const rawName = body.name;
  const rawEmail = body.email;
  const rawPassword = body.password;
  const rawUsername = body.username;

  if (!isPlainString(rawName) || rawName.trim().length < 2 || rawName.trim().length > 80) {
    return { ok: false, error: 'Name must be between 2 and 80 characters.' };
  }
  if (!isPlainString(rawEmail) || !EMAIL_REGEX.test(rawEmail.trim().toLowerCase())) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!isPlainString(rawPassword) || rawPassword.length < 8 || rawPassword.length > 128) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }

  const email = rawEmail.trim().toLowerCase();
  const name = rawName.trim();
  let username: string;

  if (rawUsername !== undefined && rawUsername !== '') {
    if (!isPlainString(rawUsername)) {
      return { ok: false, error: 'Username must be a string.' };
    }
    const candidate = rawUsername.trim().toLowerCase().replace(/^@/, '');
    if (!USERNAME_REGEX.test(candidate)) {
      return {
        ok: false,
        error: 'Username must be 3–30 characters using lowercase letters, numbers, hyphens, or underscores.',
      };
    }
    username = candidate;
  } else {
    username = deriveUsernameFromName(name, email);
  }

  return { ok: true, data: { name, username, email, password: rawPassword } };
}

export function validateLoginInput(body: Record<string, unknown>): ValidationResult<{
  email: string;
  password: string;
}> {
  const rawEmail = body.email;
  const rawPassword = body.password;

  if (!isPlainString(rawEmail) || !EMAIL_REGEX.test(rawEmail.trim().toLowerCase())) {
    return { ok: false, error: 'Please provide a valid email address.' };
  }
  if (!isPlainString(rawPassword) || rawPassword.length === 0 || rawPassword.length > 128) {
    return { ok: false, error: 'Please provide your password.' };
  }

  return {
    ok: true,
    data: { email: rawEmail.trim().toLowerCase(), password: rawPassword },
  };
}

export function validatePostInput(body: Record<string, unknown>): ValidationResult<{
  title: string;
  content: string;
  excerpt: string;
  coverImage: string;
  tags: string[];
  status: 'draft' | 'published';
}> {
  const rawTitle = body.title;
  const rawContent = body.content;
  const rawExcerpt = body.excerpt;
  const rawCover = body.coverImage;
  const rawStatus = body.status;

  if (!isPlainString(rawTitle) || rawTitle.trim().length < 3 || rawTitle.trim().length > 160) {
    return { ok: false, error: 'Title must be between 3 and 160 characters.' };
  }
  if (!isPlainString(rawContent) || rawContent.trim().length < 10) {
    return { ok: false, error: 'Article content must be at least 10 characters.' };
  }
  if (rawContent.length > 100000) {
    return { ok: false, error: 'Article content exceeds the 100,000 character limit.' };
  }

  const status: 'draft' | 'published' = rawStatus === 'published' ? 'published' : 'draft';
  const tags = normalizeTags(body.tags);

  if (rawCover !== undefined && rawCover !== '') {
    if (!isPlainString(rawCover)) {
      return { ok: false, error: 'Cover image URL must be a valid string.' };
    }
    const cleanCover = sanitizeUrl(rawCover, true);
    if (!cleanCover) {
      return {
        ok: false,
        error: 'Cover image must be a valid http(s) URL or built-in cover path.',
      };
    }
  }

  const coverImage = isPlainString(rawCover) ? sanitizeUrl(rawCover, true) : '';
  const excerpt =
    isPlainString(rawExcerpt) && rawExcerpt.trim().length > 0
      ? rawExcerpt.trim().slice(0, 250)
      : generateExcerpt(rawContent, 220);

  return {
    ok: true,
    data: {
      title: rawTitle.trim(),
      content: rawContent,
      excerpt,
      coverImage,
      tags,
      status,
    },
  };
}

export function validateProfileInput(body: Record<string, unknown>): ValidationResult<{
  name?: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
  socialLinks?: Partial<SocialLinks>;
}> {
  const updates: {
    name?: string;
    username?: string;
    bio?: string;
    avatarUrl?: string;
    socialLinks?: Partial<SocialLinks>;
  } = {};

  if (body.name !== undefined) {
    if (!isPlainString(body.name) || body.name.trim().length < 2 || body.name.trim().length > 80) {
      return { ok: false, error: 'Display name must be between 2 and 80 characters.' };
    }
    updates.name = body.name.trim();
  }

  if (body.username !== undefined) {
    if (!isPlainString(body.username)) {
      return { ok: false, error: 'Username must be a string.' };
    }
    const candidate = body.username.trim().toLowerCase().replace(/^@/, '');
    if (!USERNAME_REGEX.test(candidate)) {
      return {
        ok: false,
        error: 'Username must be 3–30 characters using lowercase letters, numbers, hyphens, or underscores.',
      };
    }
    updates.username = candidate;
  }

  if (body.bio !== undefined) {
    if (!isPlainString(body.bio) || body.bio.length > 240) {
      return { ok: false, error: 'Bio must be 240 characters or fewer.' };
    }
    updates.bio = body.bio.trim();
  }

  if (body.avatarUrl !== undefined) {
    if (!isPlainString(body.avatarUrl)) {
      return { ok: false, error: 'Avatar URL must be a string.' };
    }
    if (body.avatarUrl.trim() === '') {
      updates.avatarUrl = '';
    } else {
      const cleanAvatar = sanitizeUrl(body.avatarUrl, true);
      if (!cleanAvatar) {
        return { ok: false, error: 'Avatar URL must be a valid http(s) URL.' };
      }
      updates.avatarUrl = cleanAvatar;
    }
  }

  if (body.socialLinks !== undefined && typeof body.socialLinks === 'object' && body.socialLinks !== null) {
    const links = body.socialLinks as Record<string, unknown>;
    const cleanLinks: Partial<SocialLinks> = {};
    for (const key of ['github', 'twitter', 'linkedin'] as const) {
      if (links[key] !== undefined) {
        if (!isPlainString(links[key])) {
          return { ok: false, error: `${key} link must be a string.` };
        }
        const trimmed = (links[key] as string).trim();
        if (trimmed === '') {
          cleanLinks[key] = '';
        } else {
          const valid = sanitizeUrl(trimmed, false);
          if (!valid) {
            return { ok: false, error: `Please enter a valid http(s) URL for ${key}.` };
          }
          cleanLinks[key] = valid;
        }
      }
    }
    updates.socialLinks = cleanLinks;
  }

  return { ok: true, data: updates };
}
