import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import Database from 'better-sqlite3';
import type { Express } from 'express';
import { runMigrations } from '../../src/db/migrations';
import createApp from '../../src/app';

describe('App', () => {
  let app: Express;

  beforeEach(() => {
    const db = new Database(':memory:');
    runMigrations(db);
    app = createApp(db);
  });

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
