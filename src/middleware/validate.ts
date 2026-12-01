import type { Request, RequestHandler } from 'express';
import type { ZodType, z } from 'zod';

// validate(schema, source) checks req[source] against a Zod schema.
// source is 'body' (default), 'params' or 'query'.
//
// Parsed (and coerced) data is always stored on req.validated[source].
// For 'body' it also replaces req.body. Express 5 makes req.query a
// read-only getter, so for 'params' and 'query' read req.validated instead,
// using validated() below to get it back with the schema's type.
export type Source = 'body' | 'params' | 'query';
const SOURCES: readonly Source[] = ['body', 'params', 'query'];

export function validate(schema: ZodType, source: Source = 'body'): RequestHandler {
  if (!SOURCES.includes(source)) {
    throw new Error(`validate(): source must be one of ${SOURCES.join(', ')}`);
  }

  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const message = result.error.issues
        .map((e) => (e.path.length ? `${e.path.join('.')}: ${e.message}` : e.message))
        .join(', ');
      res.status(400).json({ error: message });
      return;
    }
    req.validated = { ...req.validated, [source]: result.data };
    if (source === 'body') req.body = result.data;
    next();
  };
}

// Typed read of data stored by validate(). Pass the same schema used in the route:
//   const { id } = validated(req, idParams, 'params');
export function validated<S extends ZodType>(req: Request, _schema: S, source: Source): z.infer<S> {
  if (!req.validated || !(source in req.validated)) {
    throw new Error(`validated(): no ${source} was validated for this route`);
  }
  return req.validated[source] as z.infer<S>;
}
