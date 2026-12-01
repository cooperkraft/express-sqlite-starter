import express, { type Express } from 'express';
import type { Database } from 'better-sqlite3';
import requestLogger from './middleware/request.logger';
import errorHandler from './middleware/error.handler';
import { ItemRepository } from './repositories/item.repository';
import { ItemService } from './services/item.service';
import { ItemController } from './controllers/item.controller';
import { itemRoutes } from './routes/item.routes';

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
