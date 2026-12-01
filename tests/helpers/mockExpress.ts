import { vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';

// Minimal req/res/next doubles for unit-testing middleware without HTTP.
export function mockReq(fields: Partial<Request> = {}): Request {
  return fields as Request;
}

export function mockRes() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  return res as typeof res & Response;
}

export function mockNext() {
  return vi.fn() as ReturnType<typeof vi.fn> & NextFunction;
}
