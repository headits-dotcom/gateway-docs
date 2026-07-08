import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env } from './config/env';
import apiRouter from './routes';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.CORS_ORIGINS_LIST.includes('*') ? true : env.CORS_ORIGINS_LIST,
      credentials: true,
    })
  );

  app.use(compression());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  const limiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    max: env.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use(env.API_BASE_PATH, limiter);

  // Serve locally stored files (used only when STORAGE_PROVIDER=LOCAL)
  app.use('/files', express.static(path.resolve(process.cwd(), env.LOCAL_STORAGE_PATH)));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Gateway Docs API is running 🚀",
    status: "OK",
    api: env.API_BASE_PATH,
  });
});
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});
  app.use(env.API_BASE_PATH, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
