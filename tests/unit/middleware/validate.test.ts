import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { validate, validated, type Source } from '../../../src/middleware/validate';
import { mockReq, mockRes, mockNext } from '../../helpers/mockExpress';

describe('validate middleware', () => {
  const schema = z.object({ name: z.string().min(1), age: z.number().int().positive() });

  it('calls next() when body is valid', () => {
    const req = mockReq({ body: { name: 'Alice', age: 30 } });
    const res = mockRes();
    const next = mockNext();
    validate(schema)(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 400 when body is invalid', () => {
    const req = mockReq({ body: { name: '', age: -1 } });
    const res = mockRes();
    const next = mockNext();
    validate(schema)(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
    expect(next).not.toHaveBeenCalled();
  });

  it('replaces req.body with parsed (coerced) data', () => {
    const req = mockReq({ body: { name: 'Alice', age: 30 } });
    validate(schema)(req, mockRes(), mockNext());
    expect(req.body).toEqual({ name: 'Alice', age: 30 });
  });

  it('stores parsed body on req.validated.body', () => {
    const req = mockReq({ body: { name: 'Alice', age: 30 } });
    validate(schema)(req, mockRes(), mockNext());
    expect(req.validated?.body).toEqual({ name: 'Alice', age: 30 });
  });

  it('validates and coerces params', () => {
    const idParams = z.object({ id: z.coerce.number().int().positive() });
    const req = mockReq({ params: { id: '42' } });
    const next = mockNext();
    validate(idParams, 'params')(req, mockRes(), next);
    expect(next).toHaveBeenCalledOnce();
    expect(validated(req, idParams, 'params')).toEqual({ id: 42 });
  });

  it('returns 400 for invalid query and names the field', () => {
    const querySchema = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) });
    const req = mockReq({ query: { month: 'december' } });
    const res = mockRes();
    const next = mockNext();
    validate(querySchema, 'query')(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0]?.[0].error).toMatch(/^month:/);
    expect(next).not.toHaveBeenCalled();
  });

  it('keeps earlier validated sources when validating another', () => {
    const req = mockReq({ body: { name: 'Alice', age: 30 }, params: { id: '7' } });
    validate(schema)(req, mockRes(), mockNext());
    validate(z.object({ id: z.coerce.number() }), 'params')(req, mockRes(), mockNext());
    expect(req.validated).toEqual({ body: { name: 'Alice', age: 30 }, params: { id: 7 } });
  });

  it('throws on an unknown source', () => {
    expect(() => validate(schema, 'headers' as Source)).toThrow(/source must be/);
  });

  it('validated() throws if the source was never validated', () => {
    expect(() => validated(mockReq({}), schema, 'query')).toThrow(/no query was validated/);
  });
});
