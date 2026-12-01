import express, { type Express } from 'express';
import type { Database } from 'better-sqlite3';
import requestLogger from './middleware/requestLogger';
import errorHandler from './middleware/errorHandler';

export default function createApp(db: Database): Express {
  const app = express();

  app.use(express.json());
  app.use(requestLogger);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // register routes here

  app.use(errorHandler);

  return app;
}
