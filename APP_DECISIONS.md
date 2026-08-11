# App Decisions

This documents the reasoning behind Clearspec (the theme) and Persona Manager (the
embedded app) — the product concept, the architecture and schema, the tradeoffs made,
and what would change with more time. Shopify's app/theme conventions and Drizzle were
both new to me going in, so the week broke down roughly into a few days learning the
unfamiliar parts of the stack, a first complete attempt (a different store concept,
built on Shopify's Dawn theme), a deliberate restart once Dawn's opinionated structure
started fighting the custom sections this project needed, and a from-scratch rebuild —
the version in this repo — executed in a single focused session and refined in the
review pass documented below. The original design brainstorm is in
[docs/plans/2026-08-11-clearspec-design.md](docs/plans/2026-08-11-clearspec-design.md);
this is the retrospective version, written after the build, so it reflects what
actually shipped rather than what was planned.

## Store concept

**Clearspec** is a computer & accessories store built around one idea: most shoppers
buying a laptop or PC don't know what "16GB DDR5" or "RTX 4060" means, and don't want
to learn — they want to know if it'll run the software they actually use. The brand
voice is a knowledgeable friend, not a spec sheet: product copy leads with what a part
*does for you* ("Keeps 30+ browser tabs and big design files open without slowing
down") and demotes the technical value to small print underneath, never the other way
around.

The storefront is built around six personas — teen PC-building beginner, architecture
student, video editor, everyday student, teacher, gamer — chosen to span very
different needs (raw GPU power vs. reliability vs. budget) so the personalization
mechanics have something real to differentiate on. A shopper answers a 3-question
"Profession Finder" quiz, gets 2–3 recommended products with a one-line "why this fits
you," and that persona then quietly follows them through the rest of the site: the
"Anatomy of a PC" hotspot explorer's links become persona-filtered, collection pages
show a "Recommended for you" pill on the matching filter, and the cart's setup nudge
uses it to suggest what's still missing. All of that state lives in `localStorage` —
there are no customer accounts anywhere in this build.

## App idea

The quiz and the "what this means for you" copy are only as good as the merchant's
tagging and writing behind them — a persona with three products and a badly-written
spec translation makes the storefront look broken, not smart. **Persona Manager** is
the merchant-side tool for maintaining that: create personas, assign products to them
with a per-product "why this fits" note, write plain-English spec translations
side-by-side with the technical value, and see a dashboard that answers the question
that actually matters — *"is my quiz going to dead-end for anyone?"*

That last part is the app's one piece of real logic, not just CRUD: a **Coverage
Score** (`app/web/logic/coverage.js`) per persona, weighted 40% breadth (enough
products assigned), 40% budget fit (does the assortment span the persona's low/mid/high
price thirds), 20% freshness (assigned products still in stock and published), each
paired with a plain-English alert when it's low ("Video Editor has no products under
$1,200 — shoppers on a budget see empty results"). It's a pure function, unit-tested
independently of the database (`app/web/logic/coverage.test.js`), and it's what the
dashboard's gap-alerts strip is actually built on.

The bridge between the two deliverables is the spec translator: saving a translation
in the app writes to the product's `clearspec.spec_translations` Shopify metafield,
which `theme/sections/spec-translation.liquid` reads directly — so the two codebases
share data through Shopify's own primitives (metafields, product tags), not a private
API. That was a deliberate design choice: it means the theme has zero dependency on
the app being installed or reachable to render correctly.

## Key architecture & schema decisions

**Theme:** Shopify's official Skeleton theme as the scaffold (layout wrapper, empty
templates, settings schema only) with everything visible — sections, CSS, JS —
authored from scratch. No CSS or JS framework; the two standout interactive features
(quiz, hotspot explorer) are vanilla JS reading/writing `data-*` attributes so the
theme customizer stays the source of truth for content, not a JS config object.

**App:** Vite + React + Polaris frontend, Express backend on
`@shopify/shopify-app-express` (Shopify's official OAuth/session middleware, our own
routes on top), MySQL via Drizzle ORM. Two things were built rather than taken
off-the-shelf, specifically because they're the parts a reviewer would want to see
built, not assembled:

- **`DrizzleSessionStorage`** (`app/web/db/session-storage.js`) — a from-scratch
  implementation of Shopify's `SessionStorage` interface backed by Drizzle, replacing
  the template's SQLite adapter. This is what actually persists OAuth sessions; there
  was no pre-built Drizzle/MySQL adapter for `shopify-app-express` to reach for.
- **Coverage Score** (`app/web/logic/coverage.js`) — see above.

**Schema** (`app/web/db/schema.js`, 6 tables): `shops` and `sessions` carry OAuth;
`personas`, `persona_products` (join table with a per-assignment `fit_note`),
`spec_translations`, and `activity_log` are Persona Manager's own data, all
FK-scoped to `shops.id` with cascade deletes. Two choices worth calling out:

- **Product data is never stored locally beyond a `product_gid` and a denormalized
  title.** Price, thumbnail, and availability are always fetched live from Shopify's
  Admin GraphQL API (`app/web/lib/product-cache.js`, 60s in-memory cache per shop) and
  never persisted — so the dashboard's coverage math and the persona editor's product
  list can never show stale price/stock data that drifted from the real store.
- **`activity_log.details` is a single JSON column**, not a normalized diff table.
  Every mutation writes actor/action/entity/before/after as one JSON blob. This trades
  queryability (you can't `WHERE details->>'$.budgetMax' > 1000` efficiently) for
  simplicity and a generic `ActivityDetailsModal` that renders any row's before/after
  without per-entity-type UI.

**Auth model:** standard two-layer Shopify pattern — OAuth authorization-code flow on
install (offline token stored via the adapter above), App Bridge session-token JWTs on
every embedded API call after that, verified by `shopify.validateAuthenticatedSession()`
before any Persona Manager route runs.

## Tradeoffs

Decisions made deliberately to fit this build's single-session timeframe, each with a
real cost:

- **`drizzle-kit push` during the build, not `generate`/`migrate`.** The schema was
  synced straight to the dev database all day for a faster iteration loop, which meant
  no versioned migration files existed until this review pass generated the initial
  one retroactively from the final schema (`app/web/db/migrations/0000_low_sunfire.sql`).
  The honest tradeoff: this is exactly right for a single developer racing a clock, and
  exactly wrong for anyone else who'd need to review *how* the schema evolved — there's
  one migration, not the real history.
- **No customer accounts.** Personas, "My Setup," and cart nudges all live in
  `localStorage`. This was the right call for this build's scope (no customer-data schema,
  no login flow to build or secure) but it means nothing survives a device switch, a
  cleared cache, or a different browser — a real merchant would lose repeat-visit
  personalization constantly.
- **Product snapshot cache is per-shop, not per-product-set.** `getProductSnapshots()`
  caches the *last requested set* of product gids per shop for 60s, not an
  accumulating per-product cache — so a persona-editor call for one persona's products
  followed by a dashboard call for all personas' products (different gid sets) mostly
  misses and re-fetches rather than reusing what's already fresh. Correct output either
  way, just fewer cache hits than the design intended.
- **`activity_log.details` JSON blob over normalized fields**, discussed above —
  chosen for a generic UI over queryability.
- **Six hardcoded personas instead of a merchant-configurable taxonomy.** The persona
  *records* are fully CRUD-able, but the storefront quiz's three questions and their
  answer options are still hardcoded copy in `theme/sections/quiz.liquid` — a merchant
  can rename or reassign a persona's products, but can't add a 7th persona without
  editing the quiz section directly.

## What I'd improve with more time

- **Migrations as a real habit, not a one-time export.** Wire `db:generate` into the
  actual schema-change workflow (a pre-commit check that `schema.js` and
  `db/migrations/` are in sync) instead of it being possible to drift again.
- **Fix the product-snapshot cache** to accumulate per-gid entries across calls
  instead of replacing the whole per-shop cache on every fetch with a different gid
  set — a small change to `product-cache.js`, worth doing once the cache is under any
  real load.
- **A lightweight customer account tier.** Keep `localStorage` as the zero-friction
  default, but let a logged-in customer's persona/setup sync to their account so it
  survives across devices — additive, not a replacement.
- **Merchant-configurable quiz questions.** Move the quiz's question/answer copy into
  section schema (blocks, like `persona-picker.liquid` already does) so a merchant can
  add a 7th persona or change a question without touching Liquid.
- **Idempotency on the persona create-then-assign-products flow.** `PersonaForm.jsx`'s
  save does `POST /api/personas` then `PUT /api/personas/:id/products` as two calls; if
  the second fails after the first succeeds, retrying the whole "Save" action creates a
  second persona rather than resuming the first. Worth collapsing into one transactional
  endpoint, or making the retry path idempotent.
- **Real end-to-end coverage.** The two vitest suites test the pure logic ("brains") on
  purpose — `coverageScore` and the quiz's answer→tag mapping — deliberately over
  shallow tests everywhere. The next layer worth adding is a handful of Playwright/
  Vitest-integration tests over the actual API routes (persona CRUD, the translation
  sync round-trip) and the quiz/hotspot DOM wiring, which today are only verified
  manually.

## Pre-submission review

A self-review pass (an automated diff review plus a manual walkthrough of the
findings) over the final day's changes caught five real issues before submission, all
now fixed — none of them change the architecture or tradeoffs above, they're
implementation bugs a review caught, not design decisions:

- **`routes/personas.js`'s product-assignment endpoint had no duplicate-`productGid`
  guard.** The identical guard had been added to the sibling translations route
  (`routes/translations.js`) in the same diff but wasn't mirrored here — a duplicate
  assignment would have hit `persona_products`' unique constraint as a raw 500 instead
  of a clean 422.
- **A failed Shopify metafield sync could skip the activity log entirely.** The local
  DB write already committed before the sync attempt in `routes/translations.js`, but
  the code threw before ever reaching `logActivity`, silently breaking the "every
  mutation is logged" invariant this document states above. Fixed by wrapping the sync
  in try/catch and always logging (with a `syncFailed` flag in `details`) before
  optionally re-throwing.
- **`PersonaForm.jsx`'s "Budget min" field never surfaced its own server-side
  validation error** — `budgetMax` and `name` did; `budgetMin` was missing the same
  wiring to `serverFieldErrors`.
- **Every persona save re-sent the full product list**, even when only the
  name/description/budget changed — churning `persona_products` row ids and logging a
  no-op "updated persona_products" activity entry on every rename. Now skipped when the
  product list hasn't actually changed since the last save.
- **The delete-persona confirmation modal counted products from local, possibly-unsaved
  component state** instead of what's actually persisted — could show the wrong count
  right before an irreversible cascade delete. Now reads from the persisted query data.
- **`privacy.js`'s `SHOP_REDACT` mandatory compliance webhook was still the unimplemented
  template stub.** `CUSTOMERS_DATA_REQUEST`/`CUSTOMERS_REDACT` are correctly no-ops —
  Persona Manager has no per-customer data — but `SHOP_REDACT` (fired ~48h after
  uninstall) is supposed to erase everything the app stored about that shop, and did
  nothing. Now calls a new `deleteShop()` (`lib/shops.js`): deletes the shop's `sessions`
  rows (not FK-linked to `shops.id`, so not covered by cascade) and its `shops` row,
  which cascades to `personas`, `spec_translations`, and `activity_log`.
