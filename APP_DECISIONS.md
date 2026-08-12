# App Decisions

_Work in progress — filled in incrementally as decisions are made, not reconstructed after the fact._

## Store concept

## App idea

## Key architecture / schema decisions

### Theme ↔ app connector: shop-level metafield, not an app proxy

The theme needs to read the merchant's current rules to power the storefront quiz. Two ways to get data from the app to the theme: an app proxy endpoint the theme calls live, or syncing the data into a metafield the theme reads directly.

**Decision:** on every rule create/update/delete, the app pushes the shop's full active rule set into a shop-level metafield (`custom.pc_advisor_rules`, type `json`) via the Admin GraphQL `metafieldsSet` mutation. The theme's quiz reads that metafield at render time and matches client-side in plain JS — no app proxy, no live network call per quiz submission.

**Why:** the rule set only changes when a merchant edits it in the admin — infrequently, and never in response to a customer's quiz answer. There's no reason to pay a network round-trip on every quiz submission for data that's effectively static between merchant edits. Reading an already-rendered metafield value is also simpler to reason about and debug than standing up and securing an app proxy route.

**Mechanics:** the sync is best-effort and fires synchronously right after the DB write, not inside the same transaction — a Shopify API hiccup shouldn't roll back or block a rule save that already succeeded. If the sync call fails, it's logged server-side and surfaced to the merchant as a non-blocking warning ("rule saved, but the storefront copy may be a beat behind") rather than a failed request, since the actual data is safe in MySQL regardless.

**Verified two ways before trusting it:** first, the mechanism itself against the real dev store, independent of the app's request-handling code (a standalone script using the stored offline access token directly against the Admin API). Second, the real code path — editing a rule through the actual running app and confirming the metafield's timestamp and content updated within seconds, end to end.

**Tradeoff acknowledged:** no retry queue — a failed sync just waits for the next successful mutation to catch up, rather than actively retrying. Listed under Future Improvements below.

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

### Results UX: one adaptive template, not per-persona dashboards

Considered building structurally distinct result-page designs per customer persona (Visual Artist, Architecture Student, Engineering Student, Teacher, Computer Science Student, Hobbyist) — a different layout/visual treatment for each.

**Decision:** one consistent results template (same layout, same visual hierarchy, same components every time). Personalization comes entirely from **content** — whichever `rules` row matches the selected persona drives the plain-language reason, recommended spec tier, specs, and software recommendations shown. A small accent color/icon keyed off the rule's `track` gives a lightweight tailored feel without a second design system. Rendering happens client-side in `quiz.js`, reading the rules already embedded in the page (per the metafields decision) — one JS templating function reused across every persona, not one per persona.

**Why:** six distinct page designs means six times the sections/CSS/QA surface, in Liquid and vanilla JS that are both still new to me, with the last day of the timeline reserved for polish rather than new builds. The real risk was ending up with six inconsistent or unevenly-finished screens, which reads worse to a panel than one experience that's fully thought through. It also directly serves the brand goal of *not* overloading the customer — one well-designed pattern is simpler to understand than six, for the customer and for me building it. The store's originality lives in the concept, the use-case-first flow, and the plain-language framing — not in how many different page layouts exist, so this doesn't cost anything on that front.

**Tradeoff acknowledged:** less visually distinct between personas than fully separate designs would be — a hobbyist and an architecture student see the same layout shape, just different words and numbers. Mitigated by the track-based accent color/icon, and by writing genuinely distinct plain-language copy per persona so the *content* still feels personal even though the *frame* doesn't change.

### Matching stays single-factor: persona only, no budget or multi-select

Considered adding a second matching factor — budget tier ("cheap" vs. "best performance") or multi-select use cases (e.g. a CS student who also edits video) — on top of the existing persona-only matching.

**Decision:** kept matching to one factor (persona → recommendation). No budget question, no multi-select.

**Why:** a second factor isn't a small add-on — it either means writing distinct content for every persona × budget combination (3x the content work for 18 rows instead of 6), or replacing the simple rules lookup with a scoring/weighting engine to combine factors. The latter directly undoes the "rules table over AI/NLP — simpler, more explainable to a panel" decision above; a scoring algorithm reintroduces most of the complexity that decision was meant to avoid. It also means more quiz questions before the customer sees a result, which works against the deliberate "don't overload the consumer" framing behind the use-case-first flow. Same category of tradeoff as leaving free-text/NLP input out of scope: a real, honest limitation of a v1 tool, not an oversight.

**Revisited during the front-end redesign:** added the budget tier back in as a second matching factor, without the scoring engine this section worried about. The key realization: `specTier` was already a required field on every rule (starter/balanced/performance/pro) — it was just never used as an *input*, only ever the fixed output for a persona. Widening the quiz to ask persona + budget and matching on `(useCaseSlug, specTier)` together reuses that existing column, so it needed no new schema/migration — just loosening `rulesService.js`'s duplicate-active-rule check from "one active rule per persona" to "one active rule per persona per tier," and extending `coverageGapService.js` so merchant-facing coverage gaps are measured across the full persona × tier grid (24 combos), not just the 6 personas. Still no scoring/weighting: the lookup is still a direct equality match, just on two keys instead of one. The "more quiz questions" cost is real and accepted — mitigated by keeping the second question a single tap, same interaction cost as the first, and by having the quiz fall back to the nearest tier a persona *does* have covered rather than a dead end when a merchant hasn't filled in every cell of the grid.

## Tradeoffs

## What I'd improve with more time

- Migrate auth from the redirect flow to token exchange, Shopify's current recommended pattern for embedded apps (see tradeoff above) — would mean implementing it against `@shopify/shopify-api` directly rather than the Express template's default wiring.
- Multi-select use cases (a customer isn't always exactly one persona — e.g. a CS student who also edits video) with a ranked or blended recommendation instead of a single best match.
- ~~Budget-aware ranking~~ — done: see "Revisited during the front-end redesign" above. What's still missing is *ranking* rather than exact-match-with-fallback — e.g. weighting how far a fallback tier is from what the customer actually asked for, instead of just picking the nearest one that exists.

### Personalized loyalty/upgrade recommendations (returning customers)

A stronger, second-purchase version of the core idea: a customer who already bought a specific build gets recommended a relevant *upgrade bundle* next time they shop, instead of the site treating every visit like a first-time one — e.g. a customer on an i5-11400 / RTX 4060 / 16GB build gets pointed toward a GPU/RAM upgrade path that meaningfully improves that specific machine, not a generic "browse more products" prompt.

**Why this wasn't built now:** it's a genuinely separate feature-scope, not a small extension of the existing rules engine — roughly three new subsystems: (1) customer accounts on the storefront, (2) a way to record which specific build a customer bought (structured component data tied to the order, not just "an order happened"), and (3) a second, different matching engine — "given an existing build, what's the best upgrade" is a different problem than "given a use case, what's the best starting recommendation," and would need its own schema, admin CRUD, and seed data. Attempting a real version of this alongside still-unbuilt required deliverables (the theme quiz, metafield sync, Activity Log) risked finishing neither well. A faked/hardcoded demo version was considered and rejected — it invites "how does this actually work" in a live Q&A, and a hollow answer reads worse than not having the feature at all.

**Sketch of how I'd actually build it:**
- `customer_builds` table: `id`, `shopId` (FK), `customerId` (Shopify customer GID), `orderId`, `components` (json — cpu/gpu/ram/storage as structured data, not free text), `builtAt`.
- Populated either from a structured "build configuration" captured at checkout (e.g. line-item properties on a custom/bundle product), or via an admin screen where a merchant records what was actually assembled for an order — the second is more realistic for a small shop that hand-builds PCs to order.
- `upgrade_paths` table: `id`, `shopId` (FK), `component` (enum: cpu/gpu/ram/storage), `fromTier`, `toTier`, `reasonPlain`, `productTag` — same "plain-language reason first" pattern as the core `rules` table, applied to upgrades instead of starting recommendations.
- Matching: on a returning customer's storefront visit (or account page), look up their most recent `customer_builds` row, diff its components against `upgrade_paths` for anything below the current top tier, and surface the plain-language upgrade case the same way the quiz surfaces an initial recommendation — reusing the "reason first, specs secondary" presentation pattern rather than inventing a new one.
- This deliberately reuses the same rules-table philosophy (simple, explainable, plain-language-first) rather than introducing a different kind of system — consistent with the "rules over AI/NLP" decision above.
