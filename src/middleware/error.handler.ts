import type { ErrorRequestHandler } from 'express';

interface AppError extends Error {
  status?: number;
  code?: string;
}

// Express recognizes error handlers by their 4 parameters, so keep _next.
const errorHandler: ErrorRequestHandler = (err: AppError, _req, res, _next) => {
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    res.status(409).json({ error: 'Resource already exists' });
    return;
  }

  const status = err.status ?? 500;
  if (status >= 500) console.error(err.stack); // 4xx are expected, don't spam logs
  const message = status < 500 ? err.message : 'Internal server error';
  res.status(status).json({ error: message });
};

export default errorHandler;
