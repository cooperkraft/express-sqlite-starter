# Express + SQLite Starter

## Adding a resource

Say you're adding `widgets`. Create one file per layer, then wire it up.

### 1. Migration — `src/db/schema.sql`

Append the table to `schema.sql`. `runMigrations(db)` (in `src/db/migrations.ts`) reads this file and runs it on every start and in every test, so every statement must be idempotent (`IF NOT EXISTS`).

```sql
CREATE TABLE IF NOT EXISTS widgets (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
```

### 2. Model — `src/models/widget.ts`

Domain types. No SQL, no HTTP.

```ts
import type { z } from 'zod';
import type { createWidgetBody } from '../schemas/widget.schemas';

export interface Widget {
  id: number;
  name: string;
  priceCents: number;
  createdAt: string;
}

export type NewWidget = z.infer<typeof createWidgetBody>;
```

### 3. Schema — `src/schemas/widget.schemas.ts`

Zod shapes shared by the route (validation) and controller (reading input).

```ts
import { z } from 'zod';

export const idParams = z.object({ id: z.coerce.number().int().positive() });

export const createWidgetBody = z.object({
  name: z.string().trim().min(1),
  priceCents: z.number().int().nonnegative(), // always cents, never floats
});
```

### 4. Repository — `src/repositories/widget.repository.ts`

All SQL. Maps snake_case rows → camelCase domain objects. Nothing above this layer sees raw rows.

```ts
import type { Database } from 'better-sqlite3';
import type { Widget, NewWidget } from '../models/widget';

interface WidgetRow { id: number; name: string; price_cents: number; created_at: string; }

const toWidget = (r: WidgetRow): Widget => ({
  id: r.id, name: r.name, priceCents: r.price_cents, createdAt: r.created_at,
});

export class WidgetRepository {
  constructor(private readonly db: Database) {}

  findAll(): Widget[] {
    return this.db.prepare<[], WidgetRow>('SELECT * FROM widgets ORDER BY id').all().map(toWidget);
  }

  findById(id: number): Widget | undefined {
    const row = this.db.prepare<[number], WidgetRow>('SELECT * FROM widgets WHERE id = ?').get(id);
    return row && toWidget(row);
  }

  create({ name, priceCents }: NewWidget): Widget {
    const { lastInsertRowid } = this.db
      .prepare<[string, number]>('INSERT INTO widgets (name, price_cents) VALUES (?, ?)')
      .run(name, priceCents);
    const widget = this.findById(Number(lastInsertRowid));
    if (!widget) throw new Error('Insert failed');
    return widget;
  }
}
```

### 5. Service — `src/services/widget.service.ts`

Business rules. No HTTP, no SQL. Define a narrow `WidgetStore` interface so tests can mock it.

```ts
import { notFound } from '../errors/http.error';
import type { Widget, NewWidget } from '../models/widget';

export interface WidgetStore {
  findAll(): Widget[];
  findById(id: number): Widget | undefined;
  create(input: NewWidget): Widget;
}

export class WidgetService {
  constructor(private readonly store: WidgetStore) {}

  list(): Widget[] { return this.store.findAll(); }

  get(id: number): Widget {
    const w = this.store.findById(id);
    if (!w) throw notFound(`Widget ${id} not found`);
    return w;
  }

  create(input: NewWidget): Widget { return this.store.create(input); }
}
```

### 6. Controller — `src/controllers/widget.controller.ts`

HTTP only. Arrow-function fields (not methods) so they can be passed to the router without `.bind`.

```ts
import type { RequestHandler } from 'express';
import { validated } from '../middleware/validate';
import { createWidgetBody, idParams } from '../schemas/widget.schemas';
import type { WidgetService } from '../services/widget.service';

export class WidgetController {
  constructor(private readonly service: WidgetService) {}

  list: RequestHandler = (_req, res) => { res.json(this.service.list()); };

  get: RequestHandler = (req, res) => {
    const { id } = validated(req, idParams, 'params');
    res.json(this.service.get(id));
  };

  create: RequestHandler = (req, res) => {
    const input = validated(req, createWidgetBody, 'body');
    res.status(201).json(this.service.create(input));
  };
}
```

### 7. Routes — `src/routes/widget.routes.ts`

```ts
import { Router } from 'express';
import { validate } from '../middleware/validate';
import type { WidgetController } from '../controllers/widget.controller';
import { createWidgetBody, idParams } from '../schemas/widget.schemas';

export function widgetRoutes(controller: WidgetController): Router {
  const router = Router();
  router.get('/', controller.list);
  router.get('/:id', validate(idParams, 'params'), controller.get);
  router.post('/', validate(createWidgetBody), controller.create);
  return router;
}
```

### 8. Wire it — `src/app.ts`

```ts
import { WidgetRepository } from './repositories/widget.repository';
import { WidgetService }    from './services/widget.service';
import { WidgetController } from './controllers/widget.controller';
import { widgetRoutes }     from './routes/widget.routes';

// inside createApp:
const widgetController = new WidgetController(new WidgetService(new WidgetRepository(db)));
app.use('/widgets', widgetRoutes(widgetController));
```

### 9. Tests

- **Repository** (`tests/unit/repositories/widgetRepository.test.ts`) — real in-memory SQLite, no mocks.
- **Service** (`tests/unit/services/widgetService.test.ts`) — mock store via `vi.fn()`.
- **Integration** (`tests/integration/widgets.test.ts`) — full HTTP via supertest + in-memory SQLite.

## Configuration

Settings come from environment variables. For local development, copy `.env.example` to `.env` and edit it:

```bash
cp .env.example .env
```

`npm start` and `npm run dev` load `.env` if it exists (Node's built-in `--env-file-if-exists`, so no `dotenv` dependency). Variables already set in your shell take precedence over `.env`. `.env` is git-ignored; `.env.example` is committed, so add every new variable there.

| Variable  | Default        | Purpose                       |
|-----------|----------------|-------------------------------|
| `PORT`    | `3000`         | HTTP port                     |
| `DB_PATH` | `data/app.db`  | SQLite database file          |

Tests don't read `.env`; they use an in-memory database.

## Commands

```bash
npm start              # run on :3000 (loads .env if present)
npm run dev            # restart on file changes
npm test               # run all tests
npm run typecheck      # tsc --noEmit — run after every change
```
