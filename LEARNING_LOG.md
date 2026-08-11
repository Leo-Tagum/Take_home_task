# Learning Log

Personal notes as I build this — what I built, why it works the way it does, and what to go study further. Not a deliverable, not polished — just for me.

Entry format:
1. **What I built**
2. **Why it works this way**
3. **To study further**

---

## Day 2 (deadline day) — Use-Case Advisor redesign: rows instead of cards

1. **What I built:** replaced the 3×2 grid of icon-in-a-circle cards with a left-aligned, asymmetric layout — a narrow headline column above a full-width numbered list of persona rows (thin rule dividers, tabular index numbers, serif persona names over a sans descriptor caption, no borders/shadows/icon bubbles). Selecting a row holds a confirmed state for 380ms (accent border, bold name, arrow-to-check icon morph, other rows dimming) before the section swaps to the result, and the result now fades/slides in instead of snapping into view.

2. **Why it works this way:** the previous grid's actual problem wasn't polish, it was that "colored icon circle + bold label + gray caption in an equal-weight card grid" is the single most common SaaS features-section pattern that exists — no amount of spacing/shadow tuning fixes that, the pattern itself has to go. Dropping the per-persona icons (real work from the prior session) was the right call once the row had a number and a serif name doing the identification work instead — keeping them would've meant three competing identity signals (icon + number + name) fighting for attention in a tight row. The step-count copy ("6 paths — choose one") is computed from `rules.length` in JS rather than hardcoded, specifically because a hardcoded "six" would silently go wrong the moment a merchant deactivates one persona rule in the admin app — a small thing, but the kind of bug that's invisible until someone actually deactivates a rule and never notices the copy is now lying.

3. **To study further:** whether there's a lighter-weight way to prototype 2-3 layout directions before committing code (e.g. rough HTML/CSS variants side by side) rather than reasoning to one composition and building it directly — worked fine here because the "generic card grid" failure mode was easy to name precisely, but that won't always be true.

---

## Day 2 (deadline day) — Homepage hero section, filling a gap the theme-pull surfaced

1. **What I built:** `hero.liquid` + `section-hero.css` — the homepage hero the brief specifies (headline, subheading, dual CTAs, product image with technical-annotation callouts) — and wired it in as the first section on Home.

2. **Why it works this way:** diffing the pulled `index.json` against its previous committed version showed Dawn's placeholder `image_banner`/`featured_collection` sections had been removed from the homepage in a prior customizer session, and nothing took their place — Home went straight into the quiz with no hero at all, missing a requirement the brief calls non-negotiable. Annotation callouts are a block type with a `label` + a 4-option corner `select`, not free-typed coordinates — keeps every possible merchant input rendering somewhere sane on the image rather than needing bounds-checking. The image itself is a plain `image_picker` with Dawn's own `placeholder_svg_tag` fallback, since `seed-storefront-catalog.js` creates products with no photography yet — a merchant uploading a real hero shot later is the expected finish, not something this session can fake.

3. **To study further:** whether there's a way to have Shopify's theme-pull diff called out more visibly (e.g. a pre-push check comparing section `order` arrays between commits) so a customizer edit that silently drops a required section gets caught immediately instead of on the next full read-through.

---

## Day 2 (deadline day) — Quiz option-card redesign, caught 3 self-contradicting CSS values

1. **What I built:** redesigned the quiz's persona picker from plain text buttons into icon cards (bespoke SVG per persona, track-level fallback for anything unmapped), added a step indicator above the heading, and made the quiz section full-viewport-height on load so it reads as the storefront's lead feature rather than one section among several.

2. **Why it works this way:** before committing the draft, re-read it against the rest of the design system and found three values that didn't match their own stated intent — the option card border was `5px` where every other card (`tier-card`, `software-card`) uses `1px`; the option label/hint text (`2.5rem`/`2rem`) was larger than the result screen's own most-emphasized text, the "why this build" reasoning (`1.5rem`), which inverts the hierarchy the spec asks for; and the step indicator was `1.5rem` even though its own code comment said it should match the result screen's eyebrow treatment (`0.8rem`) — the comment and the value disagreed with each other, which is what made it easy to catch. Also dropped a `154rem` max-width the container had picked up, which broke it out of the shared `page-width` grid every sibling section (`software-spotlight`, `spec-tier-explainer`) just relies on directly with no override — consistency check against the siblings' markup is what caught that one, not the CSS in isolation.

3. **To study further:** whether a lint rule (stylelint custom rule, or just a `grep` checked in CI) could catch "declared value contradicts adjacent comment" automatically, since that was the strongest signal here and it was only caught by eye.

---

## Day 2 (deadline day) — Collections/product setup, 2 remaining custom sections

1. **What I built:** an idempotent script (`seed-storefront-catalog.js`) that creates 8 tier×device placeholder products and matching automated collections via the Admin REST API, since the dev store's "generate test data" option only gives generic snowboard sample products — useless for a PC/laptop store demo. Also built the last 2 required custom sections (spec-tier explainer, software spotlight), completing all 3.

2. **Why it works this way:** Shopify's "smart collections" (now more often called automated collections) auto-populate from tag rules — I create the collection once with `rules: [{tag: "tier-X"}, {tag: "type-Y"}]` and `disjunctive: false` (AND, not OR), and Shopify itself keeps membership current as products get tagged, no manual curation needed going forward. The collection `handle` is set explicitly to match what the quiz's JS already constructs (`${specTier}-laptop`) — the two sides agree on a naming convention rather than one reading configuration from the other. Caught a real bug this way too: the software-spotlight section's CTA linked to `#use-case-quiz`, but the quiz section had no matching `id` attribute — an anchor link to nowhere, only visible once the second section actually existed to click it from.

3. **To study further:** the difference between Shopify's REST "smart collections" and the newer GraphQL `collectionCreate` with `ruleSet` — used REST here because it was more predictable to get right quickly, but the GraphQL path is probably where new development is happening; Liquid's block/schema system for merchant-editable sections (blocks, `block_order`, `shopify_attributes`) — used it correctly by pattern-matching Dawn's own sections, but don't yet have a first-principles understanding of how the theme editor maps saved block data back onto a section at render time.

---

## Day 2 (deadline day) — Metafield sync, the theme↔app connector

1. **What I built:** `metafieldSyncService.js` — pushes active rules into a shop-level metafield via Admin GraphQL `metafieldsSet`, called from the rules routes right after a successful create/update/delete. Verified twice: once as a standalone script hitting Shopify's API directly with the stored access token (proves the mechanism), once by actually editing a rule in the browser and watching the metafield's timestamp/content update within seconds (proves the real code path).

2. **Why it works this way:** couldn't run the real app's `shopify.js` in a standalone script — `shopifyApp()` requires the API key/secret, which the Shopify CLI injects into the dev server's process environment at launch and never writes to disk (for good reason — don't want secrets sitting in a file). So the first verification pass bypassed the SDK wrapper entirely and called the Admin GraphQL endpoint with a plain `fetch()` using the access token already sitting in MySQL from a completed OAuth flow — a REST/GraphQL call only needs the shop domain + token, not the app's client ID/secret (those are only used during the OAuth handshake itself). That's also why testing "does the mechanism work" and "does the actual code path work" ended up being two separate checks — proving one doesn't automatically prove the other when the untested piece is *how the process gets its credentials*, not the API call itself.

3. **To study further:** exactly how the Shopify CLI injects env vars into the dev server process (where they actually come from — Partners API at `shopify app dev` launch time, presumably, but didn't trace it precisely); GraphQL Admin API rate limiting / cost points, since this sync fires on every single rule mutation with no batching.

---

## Day 2 (deadline day) — Rule create/edit form, designed via the UI/UX template

1. **What I built:** the create/edit rule form (`pages/rules/new.jsx`, `pages/rules/[id].jsx`), designed by actually working through `docs/ui-ux-prompt-template.md` first instead of jumping to code — the filled spec is in `docs/specs/rule-create-edit-form.md`. Backend validation (duplicate-active-slug block, require software, require all spec fields) verified with a throwaway script before wiring the UI to it.

2. **Why it works this way:** the persona field is a dropdown fed from a new `/api/use-cases` route instead of free text, so a rule can never target a use case the quiz doesn't actually show — a typo in a free-text slug would've created a silently orphaned rule. Validation lives in the service layer (`rulesService.js`), not just the route — `updateRule` validates the *effective merged row* (existing data + incoming changes), not just whatever fields a given request happened to send, so a partial update can't leave the row in an invalid state. Delete requires a confirmation modal — caught as a gap while filling out the "states to cover" section of the template, not something I'd have thought to add otherwise.

3. **To study further:** why Drizzle types JSON columns as `unknown` by default instead of something narrower (`.$type<T>()` annotations — didn't have time to explore mid-build); the actual difference between validating at the API boundary vs. the service layer vs. the database constraint level, and when each is the right layer for a given rule.

---

## Day 1 — Milestone A: app installs & embeds, default auth

1. **What I built:** Scaffolded `/app` from Shopify's official Node/Express + Vite/React template, ran `shopify app dev` against the dev store (`purposebuilt-jhshgmev.myshopify.com`), approved the install, and confirmed the app renders embedded inside Shopify admin (the default "Product Counter" demo page).

2. **Why it works this way:** The app is a completely normal external web app (Node backend + React frontend) — Shopify doesn't host it. "Embedded" just means Shopify loads the app's URL inside an iframe within the admin UI. During dev, `shopify app dev` runs the app locally *and* opens a public tunnel so Shopify's servers/browser can reach `localhost` — that tunnel is what the Preview URL pointed at. Auth uses the classic OAuth **redirect flow** (`shopify.auth.begin()` → `/api/auth/callback`), not token exchange — the officially-maintained `@shopify/shopify-app-express` package only supports the redirect pattern; token exchange would require hand-rolling against the lower-level `@shopify/shopify-api` package instead. Went with the maintained default — see `APP_DECISIONS.md` for the full reasoning. Session data (right now, which shop installed + its access token) is stored by the template's default `SQLiteSessionStorage` — that gets swapped for a custom Drizzle+MySQL version next (Milestone B), while keeping this default flow proven-working first so any bug introduced later is isolated to the storage swap, not the whole auth chain.

3. **To study further:** How the dev tunnel actually works under the hood (what `shopify app dev` is doing to expose localhost publicly); the mechanics of the classic OAuth redirect flow inside an iframe (why "exit iframe" pages are needed, what App Bridge does there); what a Shopify "session" object actually contains beyond just the access token.

---

## Day 1 — Milestone B: real OAuth persisted to MySQL via Drizzle

1. **What I built:** `db/schema.js` (shops/rules/activity_log tables), `db/client.js` (Drizzle + mysql2 pool), `db/sessionStorage.js` (`DrizzleMySQLSessionStorage`, a hand-rolled implementation of `@shopify/shopify-api`'s `SessionStorage` interface), and swapped it into `shopify.js` in place of the template's default `SQLiteSessionStorage`. Ran `drizzle-kit generate` + `migrate` against the MySQL container, then reinstalled the app and confirmed a real session row landed in MySQL (`offline_purposebuilt-jhshgmev.myshopify.com`, real access token, `write_products` scope).

2. **Why it works this way:** `@shopify/shopify-api`'s `Session` class has a fixed set of properties (id, shop, state, isOnline, scope, accessToken, expires, onlineAccessInfo) and two helper methods — `session.toPropertyArray()` (Session → array of [key, value] pairs, ready for a DB write) and `Session.fromPropertyArray()` (array of DB row entries → Session, going the other way). By naming the `shops` table's columns exactly the same as the Session class's own property names, storing/loading becomes a direct round-trip with zero field-mapping code — the same trick the official SQLite/Postgres storage adapters use internally (confirmed by reading the actual SQLite adapter source in `node_modules`). `expires` is stored as a plain number (ms since epoch) since that's literally what `toPropertyArray()` produces (`value.getTime()`); no need for the seconds-conversion the SQLite adapter does (that was just to fit SQLite's integer column comfortably).

    One real bug hit along the way: the dev server kept crashing with `DATABASE_URL is not set` even after creating `.env` — because `.env` was sitting in `/app` (the workspace root) while the actual Node process's cwd is `/app/web` (where `dotenv/config` looks by default). Moved `.env` into `/app/web` and it resolved immediately. Lesson: in an npm-workspaces monorepo, env files need to live next to whichever workspace actually runs the process, not at the monorepo root.

3. **To study further:** How npm workspaces decide the working directory for a given workspace's scripts (why `/app/web` and not `/app`); what exactly happens during "Registering webhooks" in the OAuth completion log line; whether/how `onDuplicateKeyUpdate` in Drizzle's MySQL dialect compares to a real upsert in raw SQL.

---

## Day 1 — Theme scaffold on Dawn, walking skeleton complete

1. **What I built:** Cloned Dawn (`shopify theme init --clone-url https://github.com/Shopify/dawn.git`) into `/theme`, ran `shopify theme dev` against the same dev store, and confirmed the default Home page renders. Hit a snag first: the dev store had storefront password protection on and it wasn't toggleable off (still needed the panel/plan-related restriction), so used `--store-password` to authenticate the preview instead of disabling it.

2. **Why it works this way:** `shopify theme init`'s CLI default recently changed from Dawn to a bare "skeleton-theme" — decided to explicitly override with `--clone-url` and pull Dawn directly, since Dawn ships with working Home/Collection/Product/Cart pages, a real CSS token system, and existing sections to build on, versus skeleton-theme's empty folder structure. Dawn itself is plain Liquid + CSS + minimal vanilla JS (no framework, no build step) — fully consistent with the brief's tech requirement, not a deviation from it. Theme and app both point at the same dev store (`purposebuilt-jhshgmev.myshopify.com`) — that's literally the only thing tying the two halves of this project together, since Shopify doesn't have a first-class "bundle app + theme" concept.

3. **To study further:** How Dawn's CSS custom-property/token system is organized (which files define the tokens vs. which consume them) before starting the brand restyle; why some dev stores enforce storefront password protection even when the toggle is switched off in the UI; the practical difference between `shopify theme dev` (local preview server) and `shopify theme push` (actually publishing draft/live theme code to the store).

---

