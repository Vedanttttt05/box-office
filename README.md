# Box Office: Event Ticket Booking System

A full-stack ticket booking app where people browse upcoming concerts, conferences, sports and theatre, book seats and manage their tickets, while an admin puts events on sale and looks after them.

It was built for the Incubyte TDD kata, test first: an Express + TypeScript API backed by PostgreSQL, and a React + Tailwind frontend.

**Live demo: [box-office01.vercel.app](https://box-office01.vercel.app)**. It runs on free tiers (Vercel for the frontend, Render for the API, Neon for the database), so after a quiet spell the first request can take up to a minute while the API wakes up.

![What's on: upcoming events filtered to January 2027, with the dates filter open](docs/screenshots/whats-on-filters.png)

## Contents

- [About the project](#about-the-project)
  - [Features](#features)
  - [Business rules](#business-rules)
  - [Tech stack](#tech-stack)
  - [How it is built](#how-it-is-built)
  - [Project structure](#project-structure)
- [Running it locally](#running-it-locally)
  - [Prerequisites](#prerequisites)
  - [1. Get the code](#1-get-the-code)
  - [2. Backend](#2-backend)
  - [3. Frontend](#3-frontend)
  - [4. Sign in](#4-sign-in)
  - [Running the tests](#running-the-tests)
  - [Command reference](#command-reference)
  - [Troubleshooting](#troubleshooting)
- [API reference](#api-reference)
- [Test report](#test-report)
- [Screenshots](#screenshots)
- [Known limitations](#known-limitations)
- [My AI Usage](#my-ai-usage)

## About the project

### Features

**For everyone who signs up**

- **Accounts:** register with name, email and password, then sign in. Sessions last a day; when one ends, the app says so and asks you to sign in again.
- **What's on:** every upcoming event, soonest first, with its date, venue, category, price and seats left. Events with only a few seats left are flagged, and sold-out events are marked.
- **Search and filters:** search by event name or venue, pick a category, and narrow by a date range or a price range. Filters live in the address, so a search can be bookmarked or shared, and `/` jumps to the search box.
- **Booking:** choose how many tickets (never more than the seats left), see the total update as you go, and book. The confirmation shows the ticket with its booking reference.
- **My tickets:** bookings shown as tickets in three tabs: **Upcoming**, **Past** (once an event has started) and **Cancelled**.
- **Cancelling:** cancel a booking before its event starts, and the seats go back on sale.

**For the admin**

- **Manage events:** a table of everything on sale, with category, date, venue, price and seats left.
- **Create and edit events:** name, unique event code, category, venue, date and start time, ticket price and seats. Changes apply straight away.
- **Add seats:** put more seats on sale for an event, including one that has sold out.
- **Delete events:** an event is deleted only if nobody holds a confirmed booking for it; otherwise the app explains why it can't be.

**Throughout the app**

- Dates and times are shown in the viewer's time zone and prices in rupees (en-IN formatting).
- Forms check input as the backend does and say how to fix each field.
- The layout works on phones as well as on desktop.

### Business rules

| Area | Rule |
|------|------|
| Roles | Registering always creates a `USER`. The `ADMIN` account is created only by a seed script, from environment variables, never through the API. |
| Events | Event codes are unique and stored in capitals (`rock-27` and `ROCK-27` are the same code). The start time must be in the future, the price must be between 0 and 99,999,999.99 with at most 2 decimal places, and seats must be a whole number of at least 1. |
| Listing | Only events that haven't started are listed or found by search. They drop off once their start time passes. |
| Booking | You can't book an event that has started, or more tickets than there are seats left. Seats are taken in a single conditional update inside a transaction, so two people can't both get the last seat. The total is fixed at booking time, so later price changes don't alter it. |
| Cancelling | You can cancel only your own bookings, only once, and only before the event starts. Someone else's booking is reported as not found, so its id is never confirmed. Cancelling puts the seats back. |
| Deleting | An event with confirmed bookings can't be deleted. Cancelled bookings are removed along with their event. |
| Errors | Every error response has the same shape, `{ "error": { "code": "...", "message": "..." } }`. The frontend branches on the stable `code`, never on the wording. |

### Tech stack

| Layer | Tools |
|-------|-------|
| Backend | Node.js, Express 5, TypeScript, Prisma 7 with PostgreSQL 17, zod 4 for request validation, JSON Web Tokens, bcrypt password hashing |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8, TanStack Query 5, Radix UI primitives, zod 4 |
| Testing | Jest 30 + Supertest against a real PostgreSQL test database (backend); Vitest 5 + Testing Library + Mock Service Worker (frontend) |
| Tooling | Docker Compose for the databases, oxlint, GitHub Actions running both test suites on every push and pull request |

### How it is built

**Test-driven, step by step.** Every behaviour change went through red → green → refactor, and each step is its own commit (`test: …`, then `feat:` or `fix: …`, then an optional `refactor: …`). Reading `git log` shows the project growing one tested behaviour at a time.

**Backend layers.** A request travels through:

```
route → requireAuth / requireRole → validateBody / validateQuery (zod) → controller → service → repository → Prisma → PostgreSQL
```

- **Controllers** only translate HTTP: read the request, call a service, send the result.
- **Services** hold the business rules (an event that has started can't be booked, an event with bookings can't be deleted, …).
- **Repositories** are the only code that talks to the database, and they take care of race conditions such as two people booking the last seat.
- **Errors** are `AppError` subclasses with a status and a stable code, thrown from services or repositories. A central error middleware turns them into the shared error shape, and anything unexpected becomes a `500 INTERNAL_ERROR` without leaking internals.

**Frontend.** Pages live under `src/features/`, server state is handled by TanStack Query, and forms are validated with zod schemas that mirror the backend's rules. The tests render the whole `<App />` and drive it the way a person would: by role, label and visible text. The API is mocked at the network level with Mock Service Worker, so the frontend tests need no backend or database.

### Project structure

```
.
├── backend/
│   ├── prisma/              schema.prisma and migrations
│   ├── src/
│   │   ├── routes/          URLs, wired to middleware and controllers
│   │   ├── middleware/      auth, roles, request validation, central error handler
│   │   ├── controllers/     HTTP in, HTTP out
│   │   ├── services/        business rules
│   │   ├── repositories/    database access through Prisma
│   │   ├── validation/      zod schemas for every request body and query
│   │   ├── errors/          AppError subclasses, one per error code
│   │   ├── seed/            creates the admin account
│   │   └── __tests__/       Jest + Supertest suites
│   ├── .env.example         template for your local .env
│   └── .env.test            settings for the test database (committed)
├── frontend/
│   └── src/
│       ├── api/             fetch client, response types, wording for error codes
│       ├── auth/            session storage and route guards
│       ├── features/        pages: auth, events, booking, tickets, admin
│       ├── components/      shared UI (buttons, fields, dialogs, the ticket)
│       ├── layout/          app shell and account menu
│       └── __tests__/       Vitest + Testing Library + MSW suites
├── docs/screenshots/        screenshots used in this README
├── prompts/                 AI chat history, by session
├── .github/workflows/       CI for the backend and the frontend
└── docker-compose.yml       PostgreSQL for development and for tests
```

## Running it locally

### Prerequisites

- **Node.js** 22.12+ or 24+ (CI uses Node 24), with npm
- **Docker** with Docker Compose v2 (Docker Desktop on Windows and macOS)
- **Git**
- Free ports **5440** and **5441** (PostgreSQL), **4000** (API) and **5173** (frontend)

PostgreSQL runs in Docker, so you don't need it installed. Docker Compose starts two databases:

| Service | Host port | Database | Used for |
|---------|-----------|----------|----------|
| `db` | 5440 | `ticketing` | Development data, kept in a Docker volume |
| `db-test` | 5441 | `ticketing_test` | Tests only. It is stored in memory and wiped whenever the container stops. |

The unusual ports keep them clear of a PostgreSQL you may already run on 5432.

### 1. Get the code

```bash
git clone https://github.com/Vedanttttt05/box-office.git
cd box-office
```

### 2. Backend

Run these from `backend/`:

```bash
cd backend
npm install

# Create your local settings from the template (Windows cmd: copy .env.example .env)
cp .env.example .env
```

Open `backend/.env` and set at least `JWT_SECRET` and `ADMIN_PASSWORD`:

| Variable | What it is | Default in `.env.example` |
|----------|------------|---------------------------|
| `PORT` | Port the API listens on | `4000` |
| `DATABASE_URL` | Development database (the `db` service) | `postgresql://ticketing:ticketing@127.0.0.1:5440/ticketing?schema=public` |
| `JWT_SECRET` | Secret used to sign session tokens. Use any long random string. | `change-me-in-production` |
| `ADMIN_EMAIL` | Email of the admin account | `admin@example.com` |
| `ADMIN_PASSWORD` | Password of the admin account, at least 8 characters | `choose-a-strong-password` |
| `ADMIN_NAME` | Display name of the admin (optional) | `Admin` |

Then start the databases, set up the schema, create the admin and start the API:

```bash
npm run db:up       # start both PostgreSQL containers and wait until they're healthy
npm run db:migrate  # apply the migrations to the dev database and generate the Prisma client
npm run db:seed     # create the admin account from ADMIN_EMAIL and ADMIN_PASSWORD
npm run dev         # start the API on http://127.0.0.1:4000, reloading on changes
```

Check that it's up, with curl or by opening the address in a browser:

```bash
curl http://127.0.0.1:4000/api/health
# {"status":"ok"}
```

> Running `npm run db:seed` again is safe. It keeps exactly one admin for `ADMIN_EMAIL` and resets that account's password to `ADMIN_PASSWORD`.

### 3. Frontend

In a second terminal, from the repository root:

```bash
cd frontend
npm install
npm run dev         # start the app on http://localhost:5173, reloading on changes
```

Open **http://localhost:5173**. In development, Vite forwards every `/api` request to the backend on `127.0.0.1:4000`, so the backend from step 2 must be running.

### 4. Sign in

- **As the admin:** sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `backend/.env`. You get an extra **Admin** tab for managing events.
- **As a customer:** choose **Create account** on the sign-in page. New accounts are signed in straight away.

The database starts empty, so create a few events from the Admin tab first. They show up under **What's on** for everyone.

### Running the tests

**Backend** (needs the databases running, `npm run db:up`):

```bash
cd backend
npm test                # apply migrations to the test database, then run Jest
npm run test:coverage   # the same, with a coverage report in backend/coverage/
```

The tests run against `ticketing_test` on port 5441 (see `backend/.env.test`) and never touch your development data.

**Frontend** (no backend or database needed):

```bash
cd frontend
npm test                # run the Vitest suite once
npm run test:watch      # re-run as files change
npm run test:coverage   # with a coverage report
npm run typecheck       # type-check without building
npm run lint            # lint with oxlint (prints nothing when clean)
```

The latest results and coverage are in the [Test report](#test-report).

GitHub Actions runs both suites on every push to `master` and on pull requests. The backend job runs against a PostgreSQL service container; the frontend job also lints and builds.

### Command reference

**Backend** (`backend/`)

| Command | What it does |
|---------|--------------|
| `npm run db:up` | Start both PostgreSQL containers and wait until they're healthy |
| `npm run db:down` | Stop the containers (dev data is kept; test data is wiped) |
| `npm run db:migrate` | Apply migrations to the dev database. With `-- --name <change>`, create a new migration from schema changes |
| `npm run db:seed` | Create or reset the admin account |
| `npm run dev` | Start the API with auto-reload |
| `npm test` | Migrate the test database, then run Jest |
| `npm run test:coverage` | The same, with coverage |
| `npm run typecheck` | Type-check |
| `npm run build` | Generate the Prisma client and compile to `dist/` |
| `npm start` | Run the compiled API from `dist/` |

**Frontend** (`frontend/`)

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the app with auto-reload, proxying `/api` to the backend |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Re-run the tests as files change |
| `npm run test:coverage` | Run the tests with coverage |
| `npm run typecheck` | Type-check without building |
| `npm run lint` | Lint with oxlint |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally, also proxying `/api` |

### Troubleshooting

| Symptom | Likely cause and fix |
|---------|----------------------|
| `npm run db:up` fails with "port is already allocated" | Something else is using port 5440 or 5441. Stop it, or change the host ports in `docker-compose.yml` together with `DATABASE_URL` in `backend/.env` (and `backend/.env.test` for 5441). |
| The API fails at startup with an error about `src/generated/prisma` | The Prisma client hasn't been generated yet. Run `npm run db:migrate`, or `npx prisma generate`, from `backend/`. |
| The app says "The server couldn’t complete that request" and the Vite terminal logs `http proxy error … ECONNREFUSED` | The backend isn't running on port 4000. Start it with `npm run dev` in `backend/`. |
| Admin sign-in is refused | The admin wasn't seeded, or `.env` changed afterwards. Run `npm run db:seed` again. |
| Backend tests fail to connect | The `db-test` container isn't running. Run `npm run db:up` first. |

## API reference

All endpoints are under `/api` and exchange JSON. Endpoints marked **user** or **admin** need an `Authorization: Bearer <token>` header with the token returned by register or login.

| Method | Path | Access | What it does |
|--------|------|--------|--------------|
| `GET` | `/api/health` | public | Liveness check |
| `POST` | `/api/auth/register` | public | Create a customer account `{ name, email, password }`; returns `{ token, user }` |
| `POST` | `/api/auth/login` | public | Sign in with `{ email, password }`; returns `{ token, user }` |
| `GET` | `/api/events` | user | Upcoming events, soonest first |
| `GET` | `/api/events/search` | user | Upcoming events filtered by `name`, `venue`, `category`, `from`, `to`, `minPrice` and `maxPrice` (all optional) |
| `POST` | `/api/events` | admin | Create an event `{ code, name, venue, category, startsAt, price, seatsAvailable }` |
| `PUT` | `/api/events/:id` | admin | Update any of those fields |
| `DELETE` | `/api/events/:id` | admin | Delete an event that has no confirmed bookings |
| `POST` | `/api/events/:id/add-seats` | admin | Add seats `{ seats }` |
| `POST` | `/api/events/:id/book` | user | Book tickets `{ tickets }` |
| `GET` | `/api/bookings/me` | user | Your bookings, most recent first |
| `POST` | `/api/bookings/:id/cancel` | user | Cancel one of your bookings |

Categories are `CONCERT`, `CONFERENCE`, `SPORTS` and `THEATRE`. Dates are ISO 8601, and prices are in rupees.

**Errors.** Every error, whatever its status, has this body:

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Not enough seats available" } }
```

| Status | Codes |
|--------|-------|
| 400 | `VALIDATION_ERROR`, `MALFORMED_JSON` |
| 401 | `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN` |
| 404 | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND`, `ROUTE_NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `EVENT_CODE_TAKEN`, `EVENT_HAS_CONFIRMED_BOOKINGS`, `EVENT_ALREADY_STARTED`, `NOT_ENOUGH_SEATS`, `BOOKING_ALREADY_CANCELLED` |
| 500 | `INTERNAL_ERROR` |

## Test report

From `npm run test:coverage` in each app, run on 13 December 2026 (Node 25, Windows 11).

| | Suites | Tests | Result | Statements | Branches | Functions | Lines |
|---|---:|---:|---|---:|---:|---:|---:|
| Backend (Jest + Supertest, real PostgreSQL) | 14 | 202 | all passed | 98.5% | 93.8% | 100% | 98.4% |
| Frontend (Vitest + Testing Library + MSW) | 17 | 111 | all passed | 95.9% | 90.6% | 95.4% | 96.2% |
| **Total** | **31** | **313** | **all passed** | | | | |

<details>
<summary>Backend coverage by folder</summary>

| Folder | Statements | Branches | Functions | Lines |
|--------|-----------:|---------:|----------:|------:|
| `src/` | 100.0% (19/19) | – | 100.0% (2/2) | 100.0% (18/18) |
| `src/__tests__/support/` | 100.0% (26/26) | 100.0% (2/2) | 100.0% (8/8) | 100.0% (16/16) |
| `src/controllers/` | 100.0% (33/33) | – | 100.0% (11/11) | 100.0% (33/33) |
| `src/errors/` | 100.0% (39/39) | – | 100.0% (16/16) | 100.0% (39/39) |
| `src/lib/` | 100.0% (19/19) | 100.0% (2/2) | 100.0% (5/5) | 100.0% (19/19) |
| `src/middleware/` | 95.7% (44/46) | 94.7% (18/19) | 100.0% (9/9) | 95.7% (44/46) |
| `src/repositories/` | 92.7% (51/55) | 75.0% (12/16) | 100.0% (17/17) | 92.7% (51/55) |
| `src/routes/` | 100.0% (33/33) | – | – | 100.0% (33/33) |
| `src/seed/` | 100.0% (15/15) | 100.0% (4/4) | 100.0% (2/2) | 100.0% (15/15) |
| `src/services/` | 100.0% (67/67) | 100.0% (26/26) | 100.0% (17/17) | 100.0% (67/67) |
| `src/validation/` | 100.0% (45/45) | 100.0% (12/12) | 100.0% (12/12) | 100.0% (42/42) |
| **All files** | **98.5% (391/397)** | **93.8% (76/81)** | **100.0% (99/99)** | **98.4% (377/383)** |

Jest also counts the shared test helpers in `src/__tests__/support/`. The uncovered lines are the paths for unexpected failures: the `500 INTERNAL_ERROR` fallback in the error handler, and repositories re-throwing database errors they don't recognise.

</details>

<details>
<summary>Frontend coverage by folder</summary>

| Folder | Statements | Branches | Functions | Lines |
|--------|-----------:|---------:|----------:|------:|
| `src/` | 100.0% (2/2) | – | 100.0% (1/1) | 100.0% (2/2) |
| `src/api/` | 97.6% (40/41) | 93.9% (31/33) | 100.0% (9/9) | 97.5% (39/40) |
| `src/auth/` | 96.6% (57/59) | 92.0% (23/25) | 100.0% (16/16) | 96.6% (56/58) |
| `src/components/` | 89.1% (49/55) | 90.5% (67/74) | 87.5% (28/32) | 88.9% (48/54) |
| `src/features/admin/` | 98.3% (171/174) | 88.9% (88/99) | 98.5% (67/68) | 98.2% (167/170) |
| `src/features/auth/` | 100.0% (24/24) | 94.4% (17/18) | 100.0% (6/6) | 100.0% (24/24) |
| `src/features/booking/` | 100.0% (34/34) | 90.0% (18/20) | 100.0% (14/14) | 100.0% (33/33) |
| `src/features/events/` | 95.6% (194/203) | 95.0% (170/179) | 97.5% (77/79) | 95.1% (175/184) |
| `src/features/notFound/` | 100.0% (1/1) | – | 100.0% (1/1) | 100.0% (1/1) |
| `src/features/tickets/` | 96.2% (76/79) | 87.5% (42/48) | 95.2% (40/42) | 97.3% (72/74) |
| `src/layout/` | 93.3% (14/15) | 80.0% (8/10) | 100.0% (6/6) | 92.9% (13/14) |
| `src/lib/` | 100.0% (75/75) | 86.7% (26/30) | 100.0% (23/23) | 100.0% (69/69) |
| `src/toast/` | 66.7% (14/21) | 16.7% (1/6) | 50.0% (5/10) | 76.5% (13/17) |
| **All files** | **95.9% (751/783)** | **90.6% (491/542)** | **95.4% (293/307)** | **96.2% (712/740)** |

The lowest are `src/toast/` and the shared `Modal` and `Drawer` components in `src/components/`.

</details>

## Screenshots

Captured from the running app. Every event, booking and person shown is demo data. What's on, filtered by dates, is at the top of this page; [`docs/screenshots`](docs/screenshots/README.md) describes each file.

### Customer

| Sign in | Booking from the event page |
|---------|-----------------------------|
| ![Sign in page](docs/screenshots/sign-in.png) | ![Event page with 3 tickets selected, the ticket preview and the total](docs/screenshots/event-booking.png) |

| Booking confirmed | Sold out |
|-------------------|----------|
| ![The ticket with its booking reference](docs/screenshots/booking-confirmed.png) | ![A sold-out event: the ticket is stamped and no booking is offered](docs/screenshots/sold-out.png) |

**My tickets, with a cancelled booking**

![My tickets, Cancelled tab, with the ticket stamped Cancelled](docs/screenshots/my-tickets-cancelled.png)

### Admin

| Manage events | New event, with a code already in use |
|---------------|---------------------------------------|
| ![Every event on sale, with category, date, venue, price and seats left](docs/screenshots/admin-events.png) | ![New event drawer flagging the event code as taken](docs/screenshots/admin-event-form-error.png) |

### On a phone

| What's on | My tickets |
|-----------|------------|
| ![What's on on a phone](docs/screenshots/mobile-whats-on.png) | ![My tickets on a phone](docs/screenshots/mobile-my-tickets.png) |

## Known limitations

- **Deleting an event while someone books it.** Deleting checks for confirmed bookings and removes the event in one statement, and booking takes seats in a transaction, but nothing makes the two wait for each other. If an admin deletes an event at the moment a customer books it, the delete may not see the booking that is still being written, so the event is deleted and the new booking goes with it, although the customer was told it succeeded. Locking the event row in both paths (`SELECT … FOR UPDATE`) or running them as serializable transactions would close the gap.
- **Bare dates in search are whole days in UTC.** `GET /api/events/search?from=2027-01-01&to=2027-01-31` reads the dates as UTC days, so in India (UTC+5:30) that range runs from 5:30 am on 1 January to 5:29 am on 1 February. The web app isn't affected: it turns the days you pick into exact times in your own time zone before asking. Other API clients get UTC days unless they send full timestamps.
- **No event images or descriptions.** An event has a name, code, category, venue, start time, price and seats, and nothing else. There is no poster, description, end time or seating plan.

## My AI Usage

### Tools I used
- **Claude Code (Opus)**: my main tool. It wrote the code, tests and commits inside the repo, using high and max effort for planning and harder problems.
- **Claude (chat)**: a separate conversation I turned to when I was stuck or unsure: understanding concepts I didn't know (TDD flow, layering, frontend basics), deciding what to test, getting a second opinion on Claude Code's proposals, and planning the next steps.
- **frontend-design plugin for Claude Code**: to guide the visual design of the frontend.

### How I used them
- **Backend: strict TDD, reviewed step by step.** For every behaviour, Claude Code wrote a failing test first and showed me why it failed. I reviewed each red test before it was committed, then reviewed the code that made it pass. I often changed the plan: adding edge cases (a date-only `to` covering the whole day, empty query values meaning no filter, a price cap so huge values give 400 not 500, a very large ticket count), choosing partial updates for PUT, moving tests that failed for the wrong reason into the right step, and asking for refactors such as moving booking rules into the service layer and sharing test helpers.
- **Concurrency.** I asked for race tests on booking and cancelling. Claude Code noticed its first race test passed by accident because of connection timing, made it fail reliably, then fixed the bug with a single conditional database update so seats can never go below zero.
- **Frontend.** I'm not a frontend developer, so Claude Code proposed the stack and the design, I discussed and approved the plan, and then let it build in auto mode with checkpoints where I tested the app in the browser. It still kept separate test and feature commits for the important behaviour: auth guards, the Book button's disabled states, cancel visibility, admin access and error messages.
- **Verification.** Claude Code ran an end-to-end walkthrough of every admin and customer feature against the real backend and database (76 checks), took the screenshots, and found and fixed a flaky frontend test. I also clicked through the app myself as both admin and user.
- **Documentation.** Claude Code drafted this README from the real scripts and config, and I reviewed it.
- **Commits.** Every AI-assisted commit has a `Co-authored-by: Claude` trailer. I missed the trailer on the very first setup commit, which was AI-guided; every commit after it includes it.
- **Chat history.** All sessions are exported unedited in `prompts/`.

### Reflection
AI made me much faster, especially on boilerplate, the frontend, and spotting edge cases I wouldn't have thought of alone. But it needed steering. It sometimes made decisions that were mine to make, like error formats, full vs partial updates, or what to do with past dates, and reviewing every red test before it was committed is what kept the design consistent. The biggest lesson was that the tests decide what "correct" means, so reviewing the tests mattered more than reviewing the code.
