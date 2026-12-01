# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start              # run the server on :3000 with tsx (creates data/app.db automatically)
npm run dev            # same, restarting on file changes
npm test               # run all tests once
npm run test:watch     # re-run tests on change
npm run test:coverage  # generate coverage report
npm run typecheck      # tsc --noEmit — run after every change; tests do NOT type-check
```

Run a single test file:
```bash
npx vitest run tests/unit/services/itemService.test.ts
```

## Architecture

Layered request flow: `routes → controllers → services → repositories → SQLite`

Each layer is a plain class (routes are a factory function) that receives its dependencies through the constructor, so unit tests can swap in mocks. `items` is the reference example: **copy its pattern for every new resource.**

```
server.ts                        # entry point: creates data/, opens db, runs migrations, listens
src/
  app.ts                         # createApp(db): wires repo → service → controller → routes
  db/
    connection.ts                # getDb()/closeDb(): better-sqlite3 singleton (DB_PATH env overrides)
    migrations.ts                # runMigrations(db): CREATE TABLE IF NOT EXISTS, idempotent
  errors/http.error.ts           # HttpError(status, msg), notFound(), badRequest()
  models/item.ts                 # domain types (Item, NewItem) used above the repository
  schemas/item.schemas.ts        # Zod schemas for the resource (shared by routes and controller)
  middleware/
    request.logger.ts            # logs method/url/status/ms (silent when NODE_ENV=test)
    validate.ts                  # validate(schema, source) middleware + validated(req, schema, source)
    error.handler.ts             # maps err.status to response; SQLITE_CONSTRAINT_UNIQUE → 409
  routes/
    item.routes.ts               # itemRoutes(controller): Router with validate() per route
  controllers/item.controller.ts # HTTP only: read validated input, call service, send response
  services/item.service.ts       # business rules; depends on an ItemStore interface; throws HttpError
  repositories/item.repository.ts # all SQL; typed Row → camelCase domain object
  types/express.d.ts             # adds req.validated to Express's Request type

tests/
  helpers/mockExpress.ts         # mockReq / mockRes / mockNext for middleware tests
  unit/middleware/               # middleware with mock req/res
  unit/repositories/             # real in-memory SQLite, no mocks
  unit/services/                 # mock store built from vi.fn()
  integration/                   # full HTTP via supertest + in-memory SQLite
```

## Adding a resource

1. Add its table to `runMigrations` in `src/db/migrations.ts`.
2. Add `models/x.ts`, `schemas/x.schemas.ts`, `repositories/x.repository.ts`, `services/x.service.ts` (with an `XStore` interface), `controllers/x.controller.ts`, and `routes/x.routes.ts`, following `items`.
3. Wire it in `src/app.ts` and mount it with `app.use('/x', xRoutes(controller))`.
4. Add a repository test, a service test (mock store) and an integration test.
5. Run `npm run typecheck` and `npm test`.

## Key conventions

- **Money is stored as integer cents** (`priceCents`, `price_cents INTEGER`). Never use floats for amounts. Validate with `z.number().int()`.
- DB columns are snake_case. Each repository has a private `XRow` type and maps it to the camelCase domain type. Nothing above the repository sees raw rows.
- Validation happens in routes with `validate(schema, 'body' | 'params' | 'query')`. Controllers read input with `validated(req, schema, source)`, which returns `z.infer<typeof schema>`. Don't read `req.params`/`req.query` directly (they're unvalidated strings, and Express 5 makes `req.query` read-only).
- Services signal errors by throwing `HttpError`. Express 5 forwards thrown errors to `errorHandler`, so controllers need no try/catch.
- Services depend on a small store interface, not the concrete repository, so tests can mock it with full typing.
- Controller methods are arrow-function fields typed `RequestHandler`, so they can be passed to the router without `.bind`.
- `createApp(db)` takes the database so tests can pass `new Database(':memory:')`. Every test that builds a db calls `runMigrations(db)`.
- TypeScript strict mode with `noUncheckedIndexedAccess`; no `any`. No build step: `tsx` runs the server and Vitest runs `.ts` directly.
- Relative imports have no file extension (`moduleResolution: Bundler`). Use `import type` for type-only imports (`verbatimModuleSyntax`).
- `better-sqlite3` is synchronous: no async/await in the data layer.
