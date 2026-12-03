import { readFileSync } from 'node:fs';
import type { Database } from 'better-sqlite3';

// The schema lives in schema.sql next to this file. Every statement in it must
// be idempotent (CREATE TABLE IF NOT EXISTS, etc.) so this can run on every start.
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

export function runMigrations(db: Database): void {
  db.exec(schema);
}
