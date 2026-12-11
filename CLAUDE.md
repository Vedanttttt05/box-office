# CLAUDE.md

Event Ticket Booking System: Incubyte TDD kata. Express + TypeScript backend in `backend/`, React + Tailwind frontend in `frontend/`.

## Rules

### TDD with separate commits
Every behaviour change goes through Red → Green → Refactor, each as its **own commit**:
1. `test: ...`: add a failing test only. Run it and confirm it fails for the expected reason before committing.
2. `feat: ...` (or `fix: ...`): the minimal code that makes it pass. All tests green before committing.
3. `refactor: ...`: optional cleanup with tests still green. No behaviour change.

Never put a test and its implementation in the same commit. Setup or tooling work uses `chore: ...`, and documentation uses `docs: ...`.

### Co-author trailer on every commit
Every commit message ends with **two blank lines** followed by the trailer:

```
feat: reject duplicate event code

Short explanation of what changed and why.


Co-authored-by: Claude <claude@users.noreply.github.com>
```

### One error shape for every API error
Every error response, whatever its status, has this body:

```json
{ "error": { "code": "EMAIL_TAKEN", "message": "Email is already registered" } }
```

- `code` is a stable `SCREAMING_SNAKE_CASE` identifier the frontend can branch on; `message` is human-readable.
- Throw an `AppError` subclass (`backend/src/errors/`) from services or repositories; the central error middleware turns it into the response. Controllers never write error JSON themselves.
- Anything that is not an `AppError` becomes `500` with code `INTERNAL_ERROR`, without leaking internals.
- Tests for error cases assert the full body in this shape, not just the status.

## Database

PostgreSQL runs in Docker (`docker-compose.yml` at the repo root):

| Service   | Host port | Database         | Notes                                  |
|-----------|-----------|------------------|----------------------------------------|
| `db`      | **5440**  | `ticketing`      | Dev data, persisted in a volume        |
| `db-test` | **5441**  | `ticketing_test` | Tests only, in-memory (wiped on stop)  |

Port 5432 is taken by a locally installed PostgreSQL, so never use 5432 or 5433. Connection strings use `127.0.0.1`, not `localhost`.

**Before running tests or the dev server, ask the user to run `npm run db:up` (from `backend/`) first**, or confirm the containers are running.

## Daily workflow (run from `backend/`)

| Command                                 | What it does                                         |
|-----------------------------------------|------------------------------------------------------|
| `npm run db:up`                         | Start both Postgres containers and wait until healthy |
| `npm test`                              | Migrate the test DB, then run Jest                   |
| `npm run test:coverage`                 | Same, with a coverage report                         |
| `npm run db:migrate -- --name <change>` | Create and apply a schema migration on the dev DB    |
| `npm run dev`                           | Start the API with auto-reload                       |
| `npm run db:down`                       | Stop the containers                                  |
