import type { NextFunction, Request, Response } from 'express';
import {
  clearAuthCookie,
  setAuthCookie,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware';
import { getCurrentUserById, loginUser, registerUser } from '../services/authService';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await registerUser((req.body || {}) as Record<string, unknown>);
    setAuthCookie(res, result.token);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await loginUser((req.body || {}) as Record<string, unknown>);
    setAuthCookie(res, result.token);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearAuthCookie(res);
  res.status(200).json({ message: 'Signed out successfully.' });
}

export async function me(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await getCurrentUserById(req.user!.id);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function session(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user?.id) {
    res.status(200).json({ user: null });
    return;
  }
  try {
    const user = await getCurrentUserById(req.user.id);
    res.status(200).json({ user });
  } catch {
    res.status(200).json({ user: null });
  }
}
