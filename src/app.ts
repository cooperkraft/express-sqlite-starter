import express, { type Express } from 'express';
import type { Database } from 'better-sqlite3';
import requestLogger from './middleware/requestLogger';
import errorHandler from './middleware/errorHandler';
import { ItemRepository } from './repositories/itemRepository';
import { ItemService } from './services/itemService';
import { ItemController } from './controllers/itemController';
import { itemRoutes } from './routes/itemRoutes';

export default function createApp(db: Database): Express {
  const app = express();

  app.use(express.json());
  app.use(requestLogger);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Wire each resource: repository(db) → service(repo) → controller(service) → routes
  const itemController = new ItemController(new ItemService(new ItemRepository(db)));
  app.use('/items', itemRoutes(itemController));

  app.use(errorHandler);

  return app;
}
