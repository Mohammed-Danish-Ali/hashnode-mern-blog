import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware';
import authRoutes from './routes/authRoutes';
import postRoutes from './routes/postRoutes';
import tagRoutes from './routes/tagRoutes';
import userRoutes from './routes/userRoutes';

function buildCorsOrigins(): Set<string> {
  const origins = new Set<string>(['http://localhost:3000', 'http://127.0.0.1:3000']);
  const envOrigins = [process.env.CLIENT_URL, process.env.APP_URL]
    .filter((v): v is string => Boolean(v && v.trim()))
    .flatMap((v) => v.split(',').map((item) => item.trim()));

  for (const origin of envOrigins) {
    origins.add(origin.replace(/\/+$/, ''));
  }
  return origins;
}

export function createApiRouter(): Express {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = buildCorsOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.has(normalized) || /\.run\.app$/i.test(new URL(normalized).hostname)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/tags', tagRoutes);
  app.use('/api/users', userRoutes);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
