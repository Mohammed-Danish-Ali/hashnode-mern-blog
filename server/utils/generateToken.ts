import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

// Use configured JWT_SECRET in production, or a cryptographically secure ephemeral key in memory for local dev.
const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : RUNTIME_FALLBACK_SECRET;
}

export interface JwtPayload {
  id: string;
  username: string;
  email: string;
}

export function generateToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: '7d',
    issuer: 'hashnode-platform',
  });
}

export function verifyToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, getJwtSecret(), {
    issuer: 'hashnode-platform',
  });

  if (typeof decoded !== 'object' || decoded === null || typeof (decoded as JwtPayload).id !== 'string') {
    throw new Error('Invalid token payload');
  }

  return {
    id: (decoded as JwtPayload).id,
    username: String((decoded as JwtPayload).username || ''),
    email: String((decoded as JwtPayload).email || ''),
  };
}
