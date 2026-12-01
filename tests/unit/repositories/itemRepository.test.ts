import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { runMigrations } from '../../../src/db/migrations';
import { ItemRepository } from '../../../src/repositories/item.repository';

describe('ItemRepository', () => {
  let repo: ItemRepository;

  beforeEach(() => {
    const db = new Database(':memory:');
    runMigrations(db);
    repo = new ItemRepository(db);
  });

  it('creates and finds an item as a camelCase object', () => {
    const created = repo.create({ name: 'Widget', priceCents: 1299 });
    expect(created).toMatchObject({ id: 1, name: 'Widget', priceCents: 1299 });
    expect(repo.findById(created.id)).toEqual(created);
  });

  it('returns undefined for a missing id', () => {
    expect(repo.findById(999)).toBeUndefined();
  });

  it('lists items in id order', () => {
    repo.create({ name: 'A', priceCents: 1 });
    repo.create({ name: 'B', priceCents: 2 });
    expect(repo.findAll().map((i) => i.name)).toEqual(['A', 'B']);
  });

  it('rejects duplicate names with a unique constraint error', () => {
    repo.create({ name: 'Widget', priceCents: 1 });
    expect(() => repo.create({ name: 'Widget', priceCents: 2 })).toThrow(
      expect.objectContaining({ code: 'SQLITE_CONSTRAINT_UNIQUE' }),
    );
  });
});
