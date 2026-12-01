import express, { type Express } from 'express';
import type { Database } from 'better-sqlite3';
import requestLogger from './middleware/request.logger';
import errorHandler from './middleware/error.handler';

// To wire a resource, import its four classes and mount them here:
//
//   import { WidgetRepository } from './repositories/widget.repository';
//   import { WidgetService }    from './services/widget.service';
//   import { WidgetController } from './controllers/widget.controller';
//   import { widgetRoutes }     from './routes/widget.routes';
//
// Then inside createApp:
//   const widgetController = new WidgetController(new WidgetService(new WidgetRepository(db)));
//   app.use('/widgets', widgetRoutes(widgetController));

export default function createApp(db: Database): Express {
  const app = express();

  app.use(express.json());
  app.use(requestLogger);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Wire each resource: repository(db) → service(repo) → controller(service) → routes

  app.use(errorHandler);

  return app;
}
