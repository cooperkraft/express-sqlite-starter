import express from 'express';
import requestLogger from './middleware/requestLogger.js';
import errorHandler from './middleware/errorHandler.js';

export default function createApp(db) {
  const app = express();

  app.use(express.json());
  app.use(requestLogger);

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  // register routes here

  app.use(errorHandler);

  return app;
}
