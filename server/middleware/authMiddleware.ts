import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { verifyToken, type JwtPayload } from '../utils/generateToken';

export const AUTH_COOKIE_NAME = 'hn_session';

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function extractToken(req: Request): { token: string | null; source: 'header' | 'cookie' | null } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      return { token, source: 'header' };
    }
  }

  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return { token: cookieToken.trim(), source: 'cookie' };
  }

  return { token: null, source: null };
}

function hasValidCsrfGuard(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();

  if (typeof origin === 'string' && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }

  return false;
}

const COOKIE_BASE_OPTIONS: CookieOptions & { partitioned?: boolean } = {
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  partitioned: true,
  path: '/',
};

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...COOKIE_BASE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, COOKIE_BASE_OPTIONS);
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const { token, source } = extractToken(req);
  if (!token) {
    res.status(401).json({ message: 'Authentication required. Please sign in.' });
    return;
  }

  if (source === 'cookie' && STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
    if (!hasValidCsrfGuard(req)) {
      res.status(403).json({ message: 'Request origin verification failed.' });
      return;
    }
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired session token. Please sign in again.' });
  }
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const { token } = extractToken(req);
  if (token) {
    try {
      req.user = verifyToken(token);
    } catch {
      // Ignore expired/invalid optional token on public endpoints
    }
  }
  next();
}
