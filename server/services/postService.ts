import mongoose from 'mongoose';
import { isMongoConnected } from '../config/db';
import { getLocalStore } from '../data/localStore';
import type { StoredPost, StoredUser } from '../data/seedData';
import { AppError } from '../middleware/errorMiddleware';
import { PostModel, type IPost } from '../models/Post';
import { TagModel } from '../models/Tag';
import { UserModel, type IUser } from '../models/User';
import {
  calculateReadingTime,
  ensureUniqueSlug,
  normalizeTagSlug,
  validatePostInput,
} from '../utils/postHelpers';
import { serializePublicUser, type PublicUserDTO } from './authService';

export interface PostDTO {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  coverImage: string;
  tags: string[];
  status: 'draft' | 'published';
  readingTime: number;
  createdAt: string;
  updatedAt: string;
  author: PublicUserDTO;
}

export interface PaginatedPostsResult {
  posts: PostDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface TagCountDTO {
  name: string;
  slug: string;
  postCount: number;
}

function fallbackAuthor(id: string): PublicUserDTO {
  return {
    id,
    name: 'Unknown Author',
    username: 'unknown',
    bio: '',
    avatarUrl: '',
    socialLinks: { github: '', twitter: '', linkedin: '' },
    createdAt: new Date(0).toISOString(),
  };
}

function serializeStoredPost(post: StoredPost, author?: StoredUser): PostDTO {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    content: post.content,
    excerpt: post.excerpt,
    coverImage: post.coverImage,
    tags: post.tags,
    status: post.status,
    readingTime: post.readingTime,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    author: author ? serializePublicUser(author) : fallbackAuthor(post.authorId),
  };
}

function serializeMongoPost(post: IPost & { author: IUser | mongoose.Types.ObjectId }): PostDTO {
  const populatedAuthor =
    post.author && typeof post.author === 'object' && 'username' in post.author
      ? serializePublicUser(post.author as IUser)
      : fallbackAuthor(String(post.author));

  return {
    id: String(post._id),
    title: post.title,
    slug: post.slug,
    content: post.content,
    excerpt: post.excerpt,
    coverImage: post.coverImage || '',
    tags: post.tags || [],
    status: post.status,
    readingTime: post.readingTime || calculateReadingTime(post.content),
    createdAt: post.createdAt instanceof Date ? post.createdAt.toISOString() : String(post.createdAt),
    updatedAt: post.updatedAt instanceof Date ? post.updatedAt.toISOString() : String(post.updatedAt),
    author: populatedAuthor,
  };
}

function parsePagination(rawPage: unknown, rawLimit: unknown): { page: number; limit: number } {
  const parsedPage = Number.parseInt(String(rawPage ?? '1'), 10);
  const parsedLimit = Number.parseInt(String(rawLimit ?? '10'), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 10;
  return { page, limit };
}

function scoreLocalSearch(post: StoredPost, rawSearch: string): number {
  const query = rawSearch.trim().toLowerCase();
  if (!query) {
    return 1;
  }
  const tokens = query.split(/\s+/).filter(Boolean);
  const titleLower = post.title.toLowerCase();
  const tagsLower = post.tags.join(' ').toLowerCase();
  const contentLower = post.content.toLowerCase();

  let score = 0;
  for (const token of tokens) {
    const inTitle = titleLower.includes(token);
    const inTags = tagsLower.includes(token);
    const inContent = contentLower.includes(token);
    if (!inTitle && !inTags && !inContent) {
      return 0;
    }
    if (inTitle) score += 10;
    if (inTags) score += 5;
    if (inContent) score += 2;
  }
  return score;
}

export async function listPublishedPosts(query: {
  tag?: string;
  search?: string;
  page?: number | string;
  limit?: number | string;
}): Promise<PaginatedPostsResult> {
  const { page, limit } = parsePagination(query.page, query.limit);
  const cleanTag = typeof query.tag === 'string' && query.tag.trim() ? normalizeTagSlug(query.tag) : '';
  const cleanSearch = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';

  if (isMongoConnected()) {
    const filter: Record<string, unknown> = { status: 'published' };
    if (cleanTag) {
      filter.tags = cleanTag;
    }
    if (cleanSearch) {
      filter.$text = { $search: cleanSearch };
    }

    const total = await PostModel.countDocuments(filter);
    const sortOrder: Record<string, unknown> = cleanSearch
      ? { score: { $meta: 'textScore' }, createdAt: -1 }
      : { createdAt: -1 };

    const docs = await PostModel.find(filter)
      .sort(sortOrder as Record<string, 1 | -1>)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('author');

    const posts = docs.map((doc) => serializeMongoPost(doc as IPost & { author: IUser }));
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      posts,
      pagination: { page, limit, total, totalPages, hasMore: page < totalPages },
    };
  }

  const store = getLocalStore();
  let matching = store.getPosts().filter((post) => post.status === 'published');

  if (cleanTag) {
    matching = matching.filter((post) => post.tags.includes(cleanTag));
  }

  if (cleanSearch) {
    const scored = matching
      .map((post) => ({ post, score: scoreLocalSearch(post, cleanSearch) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return new Date(b.post.createdAt).getTime() - new Date(a.post.createdAt).getTime();
      });
    matching = scored.map((item) => item.post);
  } else {
    matching = [...matching].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  const total = matching.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const slice = matching.slice((page - 1) * limit, page * limit);
  const posts = slice.map((post) => serializeStoredPost(post, store.findUserById(post.authorId)));

  return {
    posts,
    pagination: { page, limit, total, totalPages, hasMore: page < totalPages },
  };
}

export async function getPostBySlug(slug: string, viewerUserId?: string): Promise<PostDTO> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) {
    throw new AppError('Article not found.', 404);
  }

  if (isMongoConnected()) {
    const post = await PostModel.findOne({ slug: cleanSlug }).populate('author');
    if (!post) {
      throw new AppError('Article not found.', 404);
    }
    const authorId =
      typeof post.author === 'object' && '_id' in post.author
        ? String((post.author as IUser)._id)
        : String(post.author);

    if (post.status === 'draft' && authorId !== viewerUserId) {
      throw new AppError('Article not found.', 404);
    }
    return serializeMongoPost(post as IPost & { author: IUser });
  }

  const store = getLocalStore();
  const post = store.findPostBySlug(cleanSlug);
  if (!post) {
    throw new AppError('Article not found.', 404);
  }
  if (post.status === 'draft' && post.authorId !== viewerUserId) {
    throw new AppError('Article not found.', 404);
  }

  return serializeStoredPost(post, store.findUserById(post.authorId));
}

export async function getPostByIdForAuthor(postId: string, userId: string): Promise<PostDTO> {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      throw new AppError('Invalid article ID.', 400);
    }
    const post = await PostModel.findById(postId).populate('author');
    if (!post) {
      throw new AppError('Article not found.', 404);
    }
    const authorId =
      typeof post.author === 'object' && '_id' in post.author
        ? String((post.author as IUser)._id)
        : String(post.author);
    if (authorId !== userId) {
      throw new AppError('You do not have permission to edit this article.', 403);
    }
    return serializeMongoPost(post as IPost & { author: IUser });
  }

  const store = getLocalStore();
  const post = store.findPostById(postId);
  if (!post) {
    throw new AppError('Article not found.', 404);
  }
  if (post.authorId !== userId) {
    throw new AppError('You do not have permission to edit this article.', 403);
  }
  return serializeStoredPost(post, store.findUserById(post.authorId));
}

export async function listUserPosts(
  userId: string,
  statusFilter?: 'draft' | 'published'
): Promise<PostDTO[]> {
  if (isMongoConnected()) {
    const filter: Record<string, unknown> = { author: userId };
    if (statusFilter) {
      filter.status = statusFilter;
    }
    const docs = await PostModel.find(filter).sort({ updatedAt: -1 }).populate('author');
    return docs.map((doc) => serializeMongoPost(doc as IPost & { author: IUser }));
  }

  const store = getLocalStore();
  const author = store.findUserById(userId);
  return store
    .getPosts()
    .filter((post) => post.authorId === userId && (!statusFilter || post.status === statusFilter))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map((post) => serializeStoredPost(post, author));
}

async function syncTagDocumentsMongo(tags: string[]): Promise<void> {
  for (const tag of tags) {
    await TagModel.updateOne(
      { slug: tag },
      { $setOnInsert: { name: tag, slug: tag } },
      { upsert: true }
    );
  }
}

export async function createPost(
  userId: string,
  body: Record<string, unknown>
): Promise<PostDTO> {
  const validation = validatePostInput(body);
  if (!validation.ok || !validation.data) {
    throw new AppError(validation.error || 'Invalid article input.', 400);
  }

  const { title, content, excerpt, coverImage, tags, status } = validation.data;
  const readingTime = calculateReadingTime(content);

  if (isMongoConnected()) {
    const author = await UserModel.findById(userId);
    if (!author) {
      throw new AppError('Author account not found.', 401);
    }

    const existingSlugs = new Set(
      (await PostModel.find().select('slug').lean()).map((p) => String(p.slug))
    );
    const slug = ensureUniqueSlug(title, (candidate) => existingSlugs.has(candidate));

    await syncTagDocumentsMongo(tags);

    const created = await PostModel.create({
      title,
      slug,
      content,
      excerpt,
      coverImage,
      tags,
      status,
      author: author._id,
      readingTime,
    });

    const populated = await created.populate('author');
    return serializeMongoPost(populated as IPost & { author: IUser });
  }

  const store = getLocalStore();
  const author = store.findUserById(userId);
  if (!author) {
    throw new AppError('Author account not found.', 401);
  }

  const slug = ensureUniqueSlug(title, (candidate) => Boolean(store.findPostBySlug(candidate)));
  const now = new Date().toISOString();
  const created: StoredPost = {
    id: store.newObjectId(),
    title,
    slug,
    content,
    excerpt,
    coverImage,
    tags,
    status,
    authorId: author.id,
    readingTime,
    createdAt: now,
    updatedAt: now,
  };

  store.insertPost(created);
  return serializeStoredPost(created, author);
}

export async function updatePost(
  userId: string,
  postId: string,
  body: Record<string, unknown>
): Promise<PostDTO> {
  const validation = validatePostInput(body);
  if (!validation.ok || !validation.data) {
    throw new AppError(validation.error || 'Invalid article input.', 400);
  }

  const { title, content, excerpt, coverImage, tags, status } = validation.data;
  const readingTime = calculateReadingTime(content);

  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      throw new AppError('Invalid article ID.', 400);
    }
    const post = await PostModel.findById(postId);
    if (!post) {
      throw new AppError('Article not found.', 404);
    }
    if (post.author.toString() !== userId) {
      throw new AppError('You do not have permission to edit this article.', 403);
    }

    if (post.title !== title) {
      const existingSlugs = new Set(
        (await PostModel.find({ _id: { $ne: post._id } }).select('slug').lean()).map((p) =>
          String(p.slug)
        )
      );
      post.slug = ensureUniqueSlug(title, (candidate) => existingSlugs.has(candidate));
    }

    post.title = title;
    post.content = content;
    post.excerpt = excerpt;
    post.coverImage = coverImage;
    post.tags = tags;
    post.status = status;
    post.readingTime = readingTime;

    await syncTagDocumentsMongo(tags);
    await post.save();
    const populated = await post.populate('author');
    return serializeMongoPost(populated as IPost & { author: IUser });
  }

  const store = getLocalStore();
  const post = store.findPostById(postId);
  if (!post) {
    throw new AppError('Article not found.', 404);
  }
  if (post.authorId !== userId) {
    throw new AppError('You do not have permission to edit this article.', 403);
  }

  let slug = post.slug;
  if (post.title !== title) {
    slug = ensureUniqueSlug(title, (candidate) => {
      const conflict = store.findPostBySlug(candidate);
      return Boolean(conflict && conflict.id !== post.id);
    });
  }

  const updated = store.updatePost(post.id, {
    title,
    slug,
    content,
    excerpt,
    coverImage,
    tags,
    status,
    readingTime,
  });

  if (!updated) {
    throw new AppError('Article not found.', 404);
  }

  return serializeStoredPost(updated, store.findUserById(updated.authorId));
}

export async function deletePost(userId: string, postId: string): Promise<void> {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      throw new AppError('Invalid article ID.', 400);
    }
    const post = await PostModel.findById(postId);
    if (!post) {
      throw new AppError('Article not found.', 404);
    }
    if (post.author.toString() !== userId) {
      throw new AppError('You do not have permission to delete this article.', 403);
    }
    await post.deleteOne();
    return;
  }

  const store = getLocalStore();
  const post = store.findPostById(postId);
  if (!post) {
    throw new AppError('Article not found.', 404);
  }
  if (post.authorId !== userId) {
    throw new AppError('You do not have permission to delete this article.', 403);
  }
  store.deletePost(post.id);
}

export async function listTagsWithCounts(): Promise<TagCountDTO[]> {
  if (isMongoConnected()) {
    const aggregated = await PostModel.aggregate<{ _id: string; count: number }>([
      { $match: { status: 'published' } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]);

    return aggregated.map((entry) => ({
      name: entry._id,
      slug: entry._id,
      postCount: entry.count,
    }));
  }

  const store = getLocalStore();
  const counts = new Map<string, number>();

  for (const post of store.getPosts()) {
    if (post.status !== 'published') continue;
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([slug, postCount]) => ({ name: slug, slug, postCount }))
    .sort((a, b) => (b.postCount !== a.postCount ? b.postCount - a.postCount : a.slug.localeCompare(b.slug)));
}
