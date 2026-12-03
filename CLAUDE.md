# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start              # run the server on :3000 with tsx (creates data/app.db automatically; loads .env if present)
npm run dev            # same, restarting on file changes
npm test               # run all tests once
npm run test:watch     # re-run tests on change
npm run test:coverage  # generate coverage report
npm run typecheck      # tsc --noEmit — run after every change; tests do NOT type-check
```

Run a single test file:
```bash
npx vitest run tests/unit/middleware/validate.test.ts
```

## Architecture

Layered request flow: `routes → controllers → services → repositories → SQLite`

Each layer is a plain class (routes are a factory function) that receives its dependencies through the constructor, so unit tests can swap in mocks. **Copy this pattern for every new resource.**

```
server.ts                        # entry point: creates data/, opens db, runs migrations, listens
src/
  app.ts                         # createApp(db): wires repo → service → controller → routes
  db/
    connection.ts                # getDb()/closeDb(): better-sqlite3 singleton (DB_PATH env overrides)
    schema.sql                   # all tables: CREATE TABLE IF NOT EXISTS, idempotent
    migrations.ts                # runMigrations(db): reads schema.sql and db.exec()s it
  errors/http.error.ts           # HttpError(status, msg), notFound(), badRequest()
  models/                        # domain types (X, NewX) used above the repository
  schemas/                       # Zod schemas for each resource (shared by routes and controller)
  middleware/
    request.logger.ts            # logs method/url/status/ms (silent when NODE_ENV=test)
    validate.ts                  # validate(schema, source) middleware + validated(req, schema, source)
    error.handler.ts             # maps err.status to response; SQLITE_CONSTRAINT_UNIQUE → 409
  routes/                        # xRoutes(controller): Router with validate() per route
  controllers/                   # HTTP only: read validated input, call service, send response
  services/                      # business rules; depends on an XStore interface; throws HttpError
  repositories/                  # all SQL; typed Row → camelCase domain object
  types/express.d.ts             # adds req.validated to Express's Request type

tests/
  helpers/mockExpress.ts         # mockReq / mockRes / mockNext for middleware tests
  unit/middleware/               # middleware with mock req/res
  unit/repositories/             # real in-memory SQLite, no mocks
  unit/services/                 # mock store built from vi.fn()
  integration/                   # full HTTP via supertest + in-memory SQLite
```

## Adding a resource

1. Add its `CREATE TABLE IF NOT EXISTS` statement to `src/db/schema.sql` (not to `migrations.ts`).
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
- Config comes from `process.env`. The `start`/`dev` scripts load `.env` via Node's `--env-file-if-exists` flag (no `dotenv`); real env vars win over `.env`. Don't call `process.loadEnvFile()` in `server.ts`: ESM imports run first, and `connection.ts` reads `DB_PATH` at import time. Add every new variable to `.env.example` (committed); `.env` is git-ignored. Tests don't load `.env`.
