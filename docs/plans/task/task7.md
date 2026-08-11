# Task 7 — App Backend: OAuth, Drizzle Schema, API

**Est:** 2h · **Depends on:** Task 1 · **Blocks:** Tasks 8–9 · **Highest-risk task of the day**

## Objective

The template app converted to our required stack: Drizzle ORM over MySQL (replacing SQLite), a custom session-storage adapter (the visible "we implemented OAuth persistence" piece), the 5-table schema, and all REST routes the frontend needs — every mutation writing to the activity log.

## Steps

### 7.1 Drizzle setup — `app/web/db/`

```powershell
cd app/web
npm i drizzle-orm mysql2 zod
npm i -D drizzle-kit
```

`drizzle.config.js` → dialect mysql, schema `./db/schema.js`, url from `process.env.DATABASE_URL`.

### 7.2 Schema — `db/schema.js` (design §3)

- `shops`: id PK, `shop_domain` unique, `access_token`, `installed_at`
- `sessions`: Shopify session persistence for the adapter — `id` (session id) PK, `shop`, `state`, `is_online`, `expires`, `access_token`, `scope` (this is the OAuth storage table; counts alongside `shops`)
- `personas`: id PK, `shop_id` FK→shops, `name`, `icon`, `description`, `budget_min`, `budget_max`, `active` bool, timestamps
- `persona_products`: id PK, `persona_id` FK→personas (cascade delete), `product_gid`, `product_title` (denormalized for cheap rendering), `fit_note`, unique(persona_id, product_gid)
- `spec_translations`: id PK, `shop_id` FK, `product_gid`, `spec_field`, `technical_value`, `plain_english`, `synced_at`, unique(shop_id, product_gid, spec_field)
- `activity_log`: id PK, `shop_id` FK, `actor`, `action` (created/updated/deleted/synced/seeded), `entity_type`, `entity_id`, `details` JSON, `created_at`

Push: `npx drizzle-kit push` → verify tables in MySQL.

### 7.3 Drizzle session storage — `db/session-storage.js`

Class implementing Shopify's `SessionStorage` interface backed by the `sessions` table: `storeSession`, `loadSession`, `deleteSession`, `deleteSessions`, `findSessionsByShop`. Wire it into the template's `shopify.js` config replacing `SQLiteSessionStorage`. On successful auth (template's hook), upsert the `shops` row. **Test the full OAuth flow now**: uninstall the app from the dev store, reinstall, confirm a `sessions` + `shops` row appears.

### 7.4 REST API — `app/web/routes/` (mounted under the template's authenticated `/api/*` middleware)

All bodies validated with Zod; every mutation calls `logActivity(shopId, actor, action, entityType, entityId, details)` helper. Actor = shop domain (session has no user name offline; fine for scope).

- `GET /api/dashboard` — personas joined with product counts + coverage scores + alerts (calls Task 10's `coverageScore` module) + last 10 activity rows
- `GET /api/personas` / `POST /api/personas` / `PATCH /api/personas/:id` / `DELETE /api/personas/:id`
- `POST /api/personas/seed` — inserts the 6 starter personas (teen builder, architecture student, video editor, everyday student, teacher, gamer) with sensible budget ranges; idempotent (skips if any personas exist)
- `PUT /api/personas/:id/products` — replace assignments `[{ product_gid, product_title, fit_note }]`
- `GET /api/products/:gid/translations` / `PUT /api/products/:gid/translations` — upsert rows, then **sync to Shopify metafields**: GraphQL `metafieldsSet` writing namespace `clearspec`, key `spec_translations`, type `json` (the exact shape Task 3's theme section reads); set `synced_at`
- Product data for coverage math: fetch price + status via Admin GraphQL (`nodes(ids:)`) in the dashboard route; 60s in-memory cache per shop
- `GET /api/activity?type=&limit=` — filtered log

### 7.5 Error handling (design §4)

Shopify API calls: retry once on 5xx/throttle, then respond 502 with a friendly message the frontend can show. Zod failures → 422 with field errors. Central Express error handler — no unhandled rejections.

## Acceptance criteria

- [ ] Fresh install flow writes `sessions` + `shops` rows in MySQL (SQLite fully removed)
- [ ] All routes respond via authenticated fetch from the embedded frontend (verify with template's default page or curl + session token)
- [ ] Seed endpoint creates the 6 personas once; re-running is a no-op
- [ ] Saving translations updates the product's `clearspec.spec_translations` metafield — **visible on the storefront product page from Task 3** (the bridge works)
- [ ] Every mutation produces an `activity_log` row
- [ ] Commit: `feat(app): drizzle schema, mysql session storage, persona/translation/activity API`
