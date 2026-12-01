# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start              # run the server (creates data/app.db automatically)
npm test               # run all tests once
npm run test:watch     # re-run tests on change
npm run test:coverage  # generate coverage report
```

Run a single test file:
```bash
npx vitest run tests/unit/services/userService.test.js
```

## Architecture

Layered request flow: `routes → controllers → services → repositories → SQLite`

Each layer is a plain class that receives its dependencies via constructor injection, making unit testing straightforward (swap the real repo for a mock object).

```
src/
  app.js               # express factory — wires all layers together, exported for testing
  server.js            # entry point — creates db, runs migrations, starts listen
  config/database.js   # better-sqlite3 singleton + runMigrations()
  middleware/
    requestLogger.js   # logs method/url/status/ms
    validate.js        # validate() higher-order middleware + per-route schemas
    errorHandler.js    # 4-arity Express error handler; maps SQLITE_CONSTRAINT_UNIQUE → 409
  routes/userRoutes.js # Router factory — receives controller instance
  controllers/         # HTTP layer: parse params, call service, call next(err) on throw
  services/            # Business rules: 404/409 guard logic lives here
  repositories/        # All SQL; always returns plain objects from better-sqlite3

tests/
  unit/repositories/   # in-memory SQLite, no mocks
  unit/services/       # mock repo via vi.fn() objects
  integration/         # full HTTP via supertest + in-memory SQLite
```

## Key conventions

- `createApp(db)` accepts the database instance so integration tests can inject an in-memory DB.
- `runMigrations(db)` is idempotent (`CREATE TABLE IF NOT EXISTS`) and called by both the server and test setup.
- All files use ES module syntax (`import`/`export`). `"type": "module"` is set in package.json.
- `better-sqlite3` is synchronous; there is no async/await in the data layer.
