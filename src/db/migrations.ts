import type { Database } from 'better-sqlite3';

// Idempotent: safe to run on every start and in every test.
// Add a CREATE TABLE IF NOT EXISTS block here for every resource.
//
// Example:
//   db.exec(`
//     CREATE TABLE IF NOT EXISTS widgets (
//       id          INTEGER PRIMARY KEY AUTOINCREMENT,
//       name        TEXT    NOT NULL UNIQUE,
//       price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
//       created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
//     );
//   `);
export function runMigrations(db: Database): void {
  db.exec(`
    -- add your CREATE TABLE IF NOT EXISTS statements here
  `);
}
