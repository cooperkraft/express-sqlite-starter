import type { RequestHandler } from 'express';

const requestLogger: RequestHandler = (req, res, next) => {
  if (process.env.NODE_ENV === 'test') return next(); // keep test output clean
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
};

export default requestLogger;
