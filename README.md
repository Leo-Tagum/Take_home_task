# Clearspec

A computer & accessories storefront theme ("Clearspec") plus its companion embedded
app ("Persona Manager") — one product story told across two deliverables. See
[APP_DECISIONS.md](APP_DECISIONS.md) for the reasoning behind the concept and the
architecture, and [docs/plans/2026-08-11-clearspec-design.md](docs/plans/2026-08-11-clearspec-design.md)
for the original design doc this was built from.

```
take-home-project/
├── theme/     ← Shopify theme (Liquid + CSS + vanilla JS), Skeleton-based
├── app/       ← embedded app: Vite/React/Polaris frontend + Express/Drizzle/MySQL backend
└── docs/      ← design doc + task breakdown
```

## Prerequisites

- Node.js ≥ 18
- [Shopify CLI](https://shopify.dev/docs/api/shopify-cli) (`npm install -g @shopify/cli@latest`)
- Docker Desktop (for MySQL) — or a local MySQL 8 instance
- A Shopify Partner account and a development store

## 1. Theme setup

```powershell
cd theme
shopify theme dev --store <your-dev-store>.myshopify.com
```

Open the preview URL the CLI prints. No build step, no env vars — the theme is plain
Liquid/CSS/JS.

Theme unit tests (pure JS logic only — quiz answer→tag mapping):

```powershell
cd theme
npm install
npm test
```

## 2. App setup

### 2.1 Database

```powershell
docker run --name clearspec-mysql `
  -e MYSQL_ROOT_PASSWORD=clearspec `
  -e MYSQL_DATABASE=persona_manager `
  -p 3307:3306 -d mysql:8
```

> Port **3307** is used instead of the default 3306 in case something else on your
> machine already occupies it — change the port (and `DATABASE_URL` below) if 3307 is
> also taken.

### 2.2 Environment

Create `app/web/.env`:

```
DATABASE_URL=mysql://root:clearspec@localhost:3307/persona_manager
```

The Shopify-specific variables (`SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `SCOPES`,
`HOST`, …) are written automatically into this same file the first time you run
`shopify app dev` (next step) and link the app to a Partner org + dev store — you
don't set those by hand.

### 2.3 Install dependencies and apply the schema

```powershell
cd app/web
npm install
npm run db:migrate
```

`db:migrate` runs the versioned SQL migrations in `app/web/db/migrations/` (generated
with `npm run db:generate` from `db/schema.js`) against `DATABASE_URL`. It's
idempotent — safe to re-run, and safe to run again after a future schema change once
you've regenerated migrations.

### 2.4 Run the app

```powershell
cd app
shopify app dev
```

First run: log in, pick your Partner org, create/select the app, pick your dev store.
The CLI opens a tunnel, updates the app's URLs, and prompts you to install it — accept
to complete OAuth. The app then opens embedded inside the dev store's admin.

### 2.5 Seed data (optional but recommended for a live demo)

```powershell
cd app/web
npm run seed:parts   # imports a small computer-parts catalog into the dev store
npm run seed:demo    # creates the 6 starter personas + healthy/weak coverage examples
```

Or, from inside the embedded app itself: Dashboard → "Load the 6 starter personas".

### 2.6 App tests

```powershell
cd app/web
npm test
```

Runs the Coverage Score unit suite (`logic/coverage.test.js`) — pure input/output, no
DB or network required.

### Run both test suites at once

From the repo root:

```powershell
npm test
```

## Troubleshooting

- **`DATABASE_URL is not set`** — `app/web/.env` is missing or Docker's MySQL
  container isn't running (`docker ps` should show `clearspec-mysql` as `Up`).
- **`db:migrate` fails with "table already exists"** — your database already has
  these tables from an earlier `drizzle-kit push`. Either drop and recreate the
  database (`docker exec clearspec-mysql mysql -uroot -pclearspec -e "DROP DATABASE persona_manager; CREATE DATABASE persona_manager;"`)
  and re-run `npm run db:migrate`, or leave it — the schema is already equivalent,
  this only matters for a from-scratch grading environment.
- **App doesn't load embedded / OAuth loop** — re-run `shopify app dev`; the CLI
  re-syncs tunnel URLs each run and this resolves most of the time. See
  `app/README.md`'s "Known issues" section for the ngrok/Firefox-specific cases
  inherited from the Shopify Node template this app was scaffolded from.
