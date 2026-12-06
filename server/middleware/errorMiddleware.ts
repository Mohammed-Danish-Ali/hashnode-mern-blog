import type { NextFunction, Request, Response } from 'express';

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ message: 'API endpoint not found.' });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  const mongooseErr = err as { code?: number; name?: string; keyValue?: Record<string, unknown> };
  if (mongooseErr && mongooseErr.code === 11000) {
    const field = mongooseErr.keyValue ? Object.keys(mongooseErr.keyValue)[0] : 'field';
    res.status(409).json({ message: `A record with that ${field} already exists.` });
    return;
  }

  if (mongooseErr && mongooseErr.name === 'CastError') {
    res.status(400).json({ message: 'Invalid resource identifier.' });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ message: 'Invalid JSON request body.' });
    return;
  }

  console.error('Unhandled API error:', err);
  res.status(500).json({ message: 'An unexpected server error occurred.' });
}
