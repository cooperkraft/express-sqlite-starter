import { describe, it, expect, vi } from 'vitest';
import { z } from 'zod';
import { validate } from '../../../src/middleware/validate.js';

function mockRes() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
}

describe('validate middleware', () => {
  const schema = z.object({ name: z.string().min(1), age: z.number().int().positive() });

  it('calls next() when body is valid', () => {
    const req = { body: { name: 'Alice', age: 30 } };
    const res = mockRes();
    const next = vi.fn();
    validate(schema)(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 400 when body is invalid', () => {
    const req = { body: { name: '', age: -1 } };
    const res = mockRes();
    const next = vi.fn();
    validate(schema)(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
    expect(next).not.toHaveBeenCalled();
  });

  it('replaces req.body with parsed (coerced) data', () => {
    const req = { body: { name: 'Alice', age: 30 } };
    validate(schema)(req, mockRes(), vi.fn());
    expect(req.body).toEqual({ name: 'Alice', age: 30 });
  });
});
