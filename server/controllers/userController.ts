import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware';
import { getPublicProfile, updateUserProfile } from '../services/userService';

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const identifier = String(req.params.username || '');
    const result = await getPublicProfile(identifier);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await updateUserProfile(req.user!.id, (req.body || {}) as Record<string, unknown>);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}
