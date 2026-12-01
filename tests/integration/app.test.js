import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import Database from 'better-sqlite3';
import { runMigrations } from '../../src/db/migrations.js';
import createApp from '../../src/app.js';

describe('App', () => {
  let app;

  beforeEach(() => {
    const db = new Database(':memory:');
    app = createApp(db);
  });

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
