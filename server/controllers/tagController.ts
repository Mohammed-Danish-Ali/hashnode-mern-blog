import type { NextFunction, Request, Response } from 'express';
import { listPublishedPosts, listTagsWithCounts } from '../services/postService';

export async function getTags(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tags = await listTagsWithCounts();
    res.status(200).json({ tags });
  } catch (err) {
    next(err);
  }
}

export async function getPostsByTag(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const slug = String(req.params.slug || '');
    const page = typeof req.query.page === 'string' ? req.query.page : undefined;
    const limit = typeof req.query.limit === 'string' ? req.query.limit : undefined;
    const result = await listPublishedPosts({ tag: slug, page, limit });
    res.status(200).json({ tag: slug.toLowerCase(), ...result });
  } catch (err) {
    next(err);
  }
}
