import mongoose from 'mongoose';
import { isMongoConnected } from '../config/db';
import { getLocalStore } from '../data/localStore';
import { AppError } from '../middleware/errorMiddleware';
import { PostModel, type IPost } from '../models/Post';
import { UserModel, type IUser } from '../models/User';
import { calculateReadingTime, validateProfileInput } from '../utils/postHelpers';
import {
  serializeAuthUser,
  serializePublicUser,
  type AuthUserDTO,
  type PublicUserDTO,
} from './authService';
import type { PostDTO } from './postService';

export interface PublicProfileResult {
  user: PublicUserDTO;
  posts: PostDTO[];
}

export async function getPublicProfile(identifier: string): Promise<PublicProfileResult> {
  const clean = identifier.trim().replace(/^@/, '');
  if (!clean) {
    throw new AppError('Author not found.', 404);
  }

  if (isMongoConnected()) {
    let user: IUser | null = null;
    if (mongoose.Types.ObjectId.isValid(clean)) {
      user = await UserModel.findById(clean);
    }
    if (!user) {
      user = await UserModel.findOne({ username: clean.toLowerCase() });
    }
    if (!user) {
      throw new AppError('Author not found.', 404);
    }

    const publicUser = serializePublicUser(user);
    const docs = await PostModel.find({ author: user._id, status: 'published' }).sort({
      createdAt: -1,
    });

    const posts: PostDTO[] = docs.map((doc: IPost) => ({
      id: String(doc._id),
      title: doc.title,
      slug: doc.slug,
      content: doc.content,
      excerpt: doc.excerpt,
      coverImage: doc.coverImage || '',
      tags: doc.tags || [],
      status: doc.status,
      readingTime: doc.readingTime || calculateReadingTime(doc.content),
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
      author: publicUser,
    }));

    return { user: publicUser, posts };
  }

  const store = getLocalStore();
  const user = store.findUserByUsername(clean) || store.findUserById(clean);
  if (!user) {
    throw new AppError('Author not found.', 404);
  }

  const publicUser = serializePublicUser(user);
  const posts: PostDTO[] = store
    .getPosts()
    .filter((post) => post.authorId === user.id && post.status === 'published')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((post) => ({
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
      author: publicUser,
    }));

  return { user: publicUser, posts };
}

export async function updateUserProfile(
  userId: string,
  body: Record<string, unknown>
): Promise<AuthUserDTO> {
  const validation = validateProfileInput(body);
  if (!validation.ok || !validation.data) {
    throw new AppError(validation.error || 'Invalid profile update.', 400);
  }

  const updates = validation.data;

  if (isMongoConnected()) {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new AppError('User account not found.', 404);
    }

    if (updates.username && updates.username !== user.username) {
      const taken = await UserModel.findOne({ username: updates.username, _id: { $ne: user._id } });
      if (taken) {
        throw new AppError('That username is already taken.', 409);
      }
      user.username = updates.username;
    }

    if (updates.name !== undefined) user.name = updates.name;
    if (updates.bio !== undefined) user.bio = updates.bio;
    if (updates.avatarUrl !== undefined) user.avatarUrl = updates.avatarUrl;
    if (updates.socialLinks) {
      user.socialLinks = {
        github: updates.socialLinks.github ?? user.socialLinks?.github ?? '',
        twitter: updates.socialLinks.twitter ?? user.socialLinks?.twitter ?? '',
        linkedin: updates.socialLinks.linkedin ?? user.socialLinks?.linkedin ?? '',
      };
    }

    await user.save();
    return serializeAuthUser(user);
  }

  const store = getLocalStore();
  const user = store.findUserById(userId);
  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  if (updates.username && updates.username !== user.username) {
    const taken = store.findUserByUsername(updates.username);
    if (taken && taken.id !== user.id) {
      throw new AppError('That username is already taken.', 409);
    }
  }

  const updated = store.updateUser(user.id, {
    ...(updates.name !== undefined ? { name: updates.name } : {}),
    ...(updates.username !== undefined ? { username: updates.username } : {}),
    ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
    ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl } : {}),
    ...(updates.socialLinks
      ? {
          socialLinks: {
            github: updates.socialLinks.github ?? user.socialLinks.github,
            twitter: updates.socialLinks.twitter ?? user.socialLinks.twitter,
            linkedin: updates.socialLinks.linkedin ?? user.socialLinks.linkedin,
          },
        }
      : {}),
  });

  if (!updated) {
    throw new AppError('User account not found.', 404);
  }

  return serializeAuthUser(updated);
}
