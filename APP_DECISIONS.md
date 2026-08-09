# App Decisions

_Work in progress — filled in incrementally as decisions are made, not reconstructed after the fact._

## Store concept

## App idea

## Key architecture / schema decisions

### OAuth: redirect flow, not token exchange

Shopify's currently-recommended pattern for embedded apps is token exchange (session token from App Bridge → swapped server-side for an access token, no browser redirect). The official Shopify CLI **Node/Express template**, however, still ships wired to the classic redirect-based OAuth flow (`shopify.auth.begin()` → `/api/auth/callback`) via `@shopify/shopify-app-express` — that package doesn't expose token exchange, only the older pattern.

**Decision:** keep the template's redirect flow as-is, rather than hand-rolling token exchange against the lower-level `@shopify/shopify-api` package.

**Why:** auth is the highest-stakes, most security-sensitive path in the app. The maintained `@shopify/shopify-app-express` package is tested and documented; hand-rolling token exchange under a tight timeline, on a stack I'm new to, concentrates risk exactly where a bug is costliest — a broken install or an auth security gap, potentially surfacing right before a live demo. The redirect flow is still a fully valid, currently-shipped, Shopify-supported pattern for embedded apps, just not the newest one. Time saved here goes toward the parts of the brief actually being evaluated for creativity and product thinking (rules engine, dashboard, quiz, branding).

**Tradeoff acknowledged:** this isn't the most current pattern Shopify recommends, and a reviewer who knows Shopify deeply may notice. Listed under Future Improvements below.

### Custom Drizzle session storage, not the official MySQL package

`@shopify/shopify-app-session-storage-mysql` exists and would work, but it manages its own raw-SQL table outside Drizzle — meaning only the business tables (`rules`, `activity_log`) would be Drizzle-managed, and sessions would live in a separate, unmigrated table.

**Decision:** hand-roll a small `DrizzleMySQLSessionStorage` (`app/web/db/sessionStorage.js`) implementing `@shopify/shopify-api`'s `SessionStorage` interface (`storeSession`/`loadSession`/`deleteSession`/`deleteSessions`/`findSessionsByShop`), backed by a Drizzle-managed `shops` table.

**Why:** every table — sessions included — lives in one Drizzle migration set, which is a stronger "architecture" story than mixing a Drizzle schema with an opaque package-managed table. The `shops` table's columns are named to match the `Session` class's own properties exactly (`id`, `shop`, `state`, `isOnline`, `scope`, `accessToken`, `expires`, `onlineAccessInfo`), so rows round-trip through `session.toPropertyArray()` / `Session.fromPropertyArray()` with zero field-mapping — the same approach Shopify's own official SQLite/Postgres adapters use internally.

### Theme base: Dawn, not the CLI's default skeleton-theme

`shopify theme init`'s current default clones a bare "skeleton-theme" — folder structure only, no working pages, sections, or CSS. Explicitly overrode this with `--clone-url` to clone **Dawn** (Shopify's official reference theme) instead.

**Why:** Dawn ships with working Home/Collection/Product/Cart pages, functional cart/variant JS, and a CSS custom-property token system designed to be restyled — meaning time goes toward the brand restyle and the custom sections/quiz (the actually-original parts) instead of rebuilding cart and page-layout mechanics from zero on a stack I'm new to, under a tight deadline. Dawn is itself plain Liquid + CSS + minimal vanilla JS, so this doesn't deviate from the brief's tech requirement — and forking Dawn is the standard, expected way real Shopify themes are built, not a shortcut around "originality" (which the brief ties to the store concept and standout feature, both fully custom here, not to the underlying page/cart plumbing).

## Tradeoffs

## What I'd improve with more time

- Migrate auth from the redirect flow to token exchange, Shopify's current recommended pattern for embedded apps (see tradeoff above) — would mean implementing it against `@shopify/shopify-api` directly rather than the Express template's default wiring.
