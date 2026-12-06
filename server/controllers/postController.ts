import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware';
import {
  createPost,
  deletePost,
  getPostByIdForAuthor,
  getPostBySlug,
  listPublishedPosts,
  listUserPosts,
  updatePost,
} from '../services/postService';

export async function getPosts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tag = typeof req.query.tag === 'string' ? req.query.tag : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const page = typeof req.query.page === 'string' ? req.query.page : undefined;
    const limit = typeof req.query.limit === 'string' ? req.query.limit : undefined;

    const result = await listPublishedPosts({ tag, search, page, limit });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getMyPosts(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status =
      req.query.status === 'draft' || req.query.status === 'published'
        ? req.query.status
        : undefined;
    const posts = await listUserPosts(req.user!.id, status);
    res.status(200).json({ posts });
  } catch (err) {
    next(err);
  }
}

export async function getMyDrafts(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const posts = await listUserPosts(req.user!.id, 'draft');
    res.status(200).json({ posts });
  } catch (err) {
    next(err);
  }
}

export async function getEditablePostById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const post = await getPostByIdForAuthor(String(req.params.id), req.user!.id);
    res.status(200).json({ post });
  } catch (err) {
    next(err);
  }
}

export async function getSinglePost(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const post = await getPostBySlug(String(req.params.slug), req.user?.id);
    res.status(200).json({ post });
  } catch (err) {
    next(err);
  }
}

export async function createNewPost(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const post = await createPost(req.user!.id, (req.body || {}) as Record<string, unknown>);
    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
}

export async function updateExistingPost(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const post = await updatePost(
      req.user!.id,
      String(req.params.id),
      (req.body || {}) as Record<string, unknown>
    );
    res.status(200).json({ post });
  } catch (err) {
    next(err);
  }
}

export async function deleteExistingPost(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await deletePost(req.user!.id, String(req.params.id));
    res.status(200).json({ message: 'Article deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
