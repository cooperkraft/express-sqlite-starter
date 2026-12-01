import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import Database from 'better-sqlite3';
import type { Express } from 'express';
import { runMigrations } from '../../src/db/migrations';
import createApp from '../../src/app';

describe('/items', () => {
  let app: Express;

  beforeEach(() => {
    const db = new Database(':memory:');
    runMigrations(db);
    app = createApp(db);
  });

  it('creates, fetches and lists an item', async () => {
    const created = await request(app).post('/items').send({ name: 'Widget', priceCents: 1299 });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ id: 1, name: 'Widget', priceCents: 1299 });

    const fetched = await request(app).get('/items/1');
    expect(fetched.status).toBe(200);
    expect(fetched.body.name).toBe('Widget');

    const list = await request(app).get('/items');
    expect(list.body).toHaveLength(1);
  });

  it('returns 404 for a missing item', async () => {
    const res = await request(app).get('/items/999');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Item 999 not found');
  });

  it('returns 400 for a non-numeric id', async () => {
    expect((await request(app).get('/items/abc')).status).toBe(400);
  });

  it('returns 400 for a float price', async () => {
    const res = await request(app).post('/items').send({ name: 'Widget', priceCents: 12.99 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/^priceCents:/);
  });

  it('returns 409 for a duplicate name', async () => {
    await request(app).post('/items').send({ name: 'Widget', priceCents: 1 });
    const res = await request(app).post('/items').send({ name: 'Widget', priceCents: 2 });
    expect(res.status).toBe(409);
  });
});
