import type { Database } from 'better-sqlite3';
import type { Item, NewItem } from '../models/item';

// Row shape exactly as SQLite returns it. Never leaves this file.
interface ItemRow {
  id: number;
  name: string;
  price_cents: number;
  created_at: string;
}

const toItem = (row: ItemRow): Item => ({
  id: row.id,
  name: row.name,
  priceCents: row.price_cents,
  createdAt: row.created_at,
});

// All SQL for items. Returns plain camelCase objects, never raw rows.
export class ItemRepository {
  constructor(private readonly db: Database) {}

  findAll(): Item[] {
    return this.db.prepare<[], ItemRow>('SELECT * FROM items ORDER BY id').all().map(toItem);
  }

  findById(id: number): Item | undefined {
    const row = this.db.prepare<[number], ItemRow>('SELECT * FROM items WHERE id = ?').get(id);
    return row && toItem(row);
  }

  create({ name, priceCents }: NewItem): Item {
    const { lastInsertRowid } = this.db
      .prepare<[string, number]>('INSERT INTO items (name, price_cents) VALUES (?, ?)')
      .run(name, priceCents);
    const item = this.findById(Number(lastInsertRowid));
    if (!item) throw new Error('Inserted item not found');
    return item;
  }
}
