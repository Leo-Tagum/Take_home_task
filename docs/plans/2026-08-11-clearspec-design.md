# Clearspec — Take-Home Project Design

**Date:** 2026-08-11 · **Timeline:** 1 day · **Status:** Validated through collaborative brainstorming

Two deliverables, one product story:

1. **Part 1 — Shopify Theme:** "Clearspec", a computer & accessories storefront for non-technical shoppers. Plain English, no jargon.
2. **Part 2 — Embedded App:** "Persona Manager", the merchant-side workflow that powers the storefront's personalization.

**Panel evaluates:** creativity, product thinking, UI/UX, code quality, architecture.

---

## 1. Concept

**The store: Clearspec** — a computer shop whose entire brand is *plain English*. Tagline direction: *"Buy the right tech. No jargon."* Non-technical shoppers (an architecture student who needs to run Revit but doesn't know what GPU means) get guidance in their own language: product cards say "Handles Revit and SketchUp smoothly" instead of "RTX 4060, 32GB DDR5".

**The one product story:** The theme asks shoppers *"what do you do?"* and recommends products using persona tags. The embedded app is the merchant-side workflow that makes this possible — creating personas, assigning products, writing plain-English spec translations, and alerting the merchant when a persona has coverage gaps. The panel sees one coherent product, not two disconnected demos.

### The 6 personas (scoped for the 1-day timeline)

These drive the quiz options, home-page persona cards, and the app's seed data:

1. **Teen PC-building beginner** — first build, needs guidance most; the hotspot section is made for them
2. **Architecture student** — Revit/SketchUp workloads, laptop or desktop
3. **Video editor** — rendering power, fast storage, color-accurate screen
4. **Everyday student** — Word/Excel/browsing, budget-friendly
5. **Teacher** — presentations, video calls, reliability, simple setup
6. **Gamer** — performance per dollar, monitor refresh rates

Each product gets tagged with 1–3 personas via the app.

### Day plan (~10 working hours)

| Block | Hours | Work |
|---|---|---|
| Setup | 0.5–1 | Shopify CLI, MySQL via Docker, Skeleton theme cloned, app scaffolded |
| Theme core | 2.5 | Branding/CSS, Home, Collection, Product, Cart |
| Quiz + My Setup | 1.5 | Profession Finder quiz, localStorage setup checklist |
| App backend | 2 | OAuth + embedded flow, Drizzle schema, API routes |
| App frontend | 2 | Dashboard, persona CRUD, activity log, gap alerts |
| Polish + README | 1 | Hotspot section, demo data, screenshots, READMEs |

**Cut order if time runs short:** theme polish first, never app functionality — the app has more hard requirements. The riskiest block is OAuth.

---

## 2. Part 1 — Shopify Theme

**Base:** Shopify's official **Skeleton theme** (`Shopify/skeleton-theme`) — the bare scaffold (layout wrapper, empty template JSON, settings schema) with no styling, sections, or JS. Everything visible is authored by us in Liquid + CSS + minimal vanilla JavaScript. README states this transparently.

**Brand look:** clean white/off-white base, one confident accent color (electric blue), generous spacing, friendly type — "Apple Store explained by a helpful friend," not a gamer-RGB aesthetic.

### Core pages

- **Home** — hero with tagline + "Find your setup" CTA into the quiz; featured personas ("I'm a student", "I edit video", "I design buildings"); featured products.
- **Collection** — product grid; each card shows a plain-English benefit line and persona badges instead of spec jargon. Tag-based filtering by persona.
- **Product** — gallery, price, add-to-cart, plus the "What this means for you" section.
- **Cart** — standard cart with a "Your setup so far" nudge showing which setup categories the cart covers.

### Custom sections (5 — requirement is 3)

1. **Persona picker** (home) — clickable persona cards linking to pre-filtered collections. Configurable via section blocks.
2. **"What this means for you"** (product page) — reads product metafields, renders spec translations: instead of "16GB DDR5 RAM" the shopper sees "Keeps 30+ browser tabs and big design files open without slowing down." Content written by the merchant in the Persona Manager app.
3. **Trust/education strip** (home) — "No jargon. Real advice. 30-day returns."
4. **Profession Finder quiz section** — standout feature #1, below.
5. **"Anatomy of a PC" hotspot explorer** — standout feature #2, below.

All sections use schema settings so they're fully editable in the theme customizer — real theme sections, not hardcoded HTML.

### Standout feature #1: Profession Finder quiz

- 3–4 questions, one at a time, all client-side JS, no backend:
  1. *What do you do?* — the six persona cards
  2. *Where do you work?* — desk at home / on the move / both
  3. *Budget?* — ranges
  4. *(optional)* Do you already own a PC or laptop?
- Answers map to product tags the merchant maintains via the app: `persona:architect`, `mobility:portable`, `budget:mid`.
- Results screen: 2–3 recommended products from a tag-filtered collection, each with a one-line *"Why this fits you"*. "See all matches" links to the persona-filtered collection.
- The chosen persona is saved to **localStorage** — this personalizes the hotspot section and collection pages afterward.

### Standout feature #2: "Anatomy of a PC" hotspot explorer

- Merchant uploads an image of a full built PC in the theme customizer.
- Each section **block** is one dot: X/Y position (percentage sliders), linked product or collection, plain-English tooltip ("**GPU** — the part that draws everything on screen. This is what makes 3D software and games run smoothly.").
- **Hover** → tooltip with part name, what it does in plain language, and the spec.
- **Click** → that part's product or collection page.
- **Personalized twist:** if a quiz persona exists in localStorage, clicks land on collections pre-filtered to that persona, and the tooltip adds "Recommended for you: [product]". Connects quiz → hotspots → collections into one experience.

### My Setup (light profile, localStorage)

- Slide-out drawer on every page: checklist of setup categories — Computer, Monitor, Keyboard, Mouse, Headset, Webcam.
- "Add to My Setup" on product cards fills the category slot. No accounts needed.
- Drawer shows completeness ("Your setup is 4/6 complete") and links empty slots to that category's collection, persona-filtered if a quiz result exists.
- Cart page reads the same data for its "Your setup so far" nudge.
- The full customer-profile + upgrade-path feature is deliberately deferred to the README roadmap (1-day scope decision).

---

## 3. Part 2 — Embedded App: Persona Manager

**Problem:** the storefront quiz is only as good as its product tagging and spec translations. Persona Manager is the merchant workflow for maintaining them — and it warns when the quiz would dead-end for a persona.

### Architecture

- **Frontend:** Vite + React + Shopify **Polaris** (native admin look, minimal custom CSS), embedded via **App Bridge**.
- **Backend:** Node.js + **Express** with **`@shopify/shopify-app-express`** — Shopify's official middleware runs the OAuth dance while we wire the routes ourselves.
- **Auth model:**
  - **OAuth (install):** authorization-code flow → offline access token stored per shop in MySQL.
  - **Embedded flow (everyday):** App Bridge hands the frontend a short-lived session-token JWT; attached to every API call; Express verifies the signature.
  - **Session storage:** custom **Drizzle + MySQL session-storage adapter**, written by us — ticks Drizzle/MySQL requirements honestly and visibly.
- **Local dev:** Shopify CLI tunnel exposes localhost to the dev store. MySQL runs in Docker.

### MySQL schema (Drizzle, 5 related tables)

- `shops` — one row per installed store: shop domain, access token, install date
- `personas` — FK → shops: name, icon, description, target budget range, active flag
- `persona_products` — join table: persona ↔ Shopify product ID, plus a per-assignment "fit note" (the "why this fits you" line)
- `spec_translations` — FK → shops: product ID, spec field (RAM/GPU/storage…), technical value, plain-English translation — synced to Shopify **metafields** so the theme's "What this means for you" section renders them
- `activity_log` — FK → shops: actor, action type, entity, timestamp, details JSON

Foreign keys and the join table make "multiple related tables" meaningful: the dashboard's coverage math joins `personas` × `persona_products` × live Shopify product data.

### Screens

**Dashboard** — answers *"is my quiz actually working?"* Six persona coverage cards (products assigned, price-band coverage, Coverage Score 0–100), an alerts strip, and a recent-activity feed.

**Persona editor (create/update workflow)** — name, icon, description, budget range; add/remove products via Shopify's resource picker; write the per-product "why this fits" line.

**Spec translator (create/update workflow)** — pick a product, see its spec fields, write plain-English translations side by side; saving syncs to Shopify metafields. This is the bridge that makes the two deliverables one product.

**Activity log** — every create/update/delete/sync writes a row (who, what, when, before/after JSON), rendered as a filterable timeline page.

### Logic feature: Coverage Score + gap alerts

Per-persona score from three weighted checks:

| Check | Weight | Logic |
|---|---|---|
| Breadth | 40% | Enough products assigned? 0 products = 0 pts, 5+ = full marks |
| Budget fit | 40% | Do assigned products span the persona's budget range? A gamer persona with only $3,000 rigs scores poorly |
| Freshness | 20% | Assigned products still in stock and published? Unavailable products decay the score |

Any check below threshold generates a plain-English alert: *"Video Editor has no products under $1,200 — shoppers on a budget see empty results."* Real merchandising logic that directly protects the storefront quiz from dead-ends — not decoration.

---

## 4. Quality, Error Handling & Testing

**Branding/UX consistency:** one design language across both deliverables — same accent color, same plain-English voice in storefront copy and app alerts. Craft touches: quiz progress dots, hotspot hover states, app empty states that guide ("No personas yet — create your first one, or load the 6 starter personas").

**Error handling (1-day scope):**
- Theme: quiz and My Setup degrade gracefully — localStorage unavailable or persona with no products → friendly fallback ("Browse all computers"), never an empty screen.
- App: Shopify API calls retry once then show a friendly error; Zod validation on every API route body; OAuth callback handles the re-install case.

**Testing (deliberate, minimal):** unit tests for the two pure-logic "brains" only — the Coverage Score calculator and the quiz answer→tags mapping. Signals judgment about what deserves tests over shallow coverage everywhere.

---

## 5. Repository & Packaging

```
take-home-project/
├── docs/plans/          ← this design doc
├── theme/               ← Liquid theme (Skeleton-based)
└── app/                 ← embedded app (Vite frontend + Express backend + Drizzle)
```

Location: `C:\Users\Leoje\Code\take-home-project` (moved out of OneDrive to avoid node_modules sync friction). One repo, one link for the panel.

**READMEs:** root README ties the product story together; per-deliverable READMEs include screenshots/GIFs (quiz, hotspots, dashboard), an architecture diagram for the app, setup instructions, and a **"what I'd build next"** roadmap (full customer profiles, upgrade-path recommendations) — where product thinking becomes explicit.

---

## 6. Requirements Traceability

### Part 1 — Theme

| Requirement | Covered by |
|---|---|
| Liquid + CSS + minimal JS | Skeleton scaffold; hand-written sections, our CSS, small vanilla JS files — no frameworks |
| Home, Collection, Product, Cart | All four core pages (§2) |
| ≥3 custom sections | 5: persona picker, spec translations, trust strip, quiz, hotspot explorer |
| ≥1 standout interactive feature | 2: Profession Finder quiz + hotspot explorer |
| Branding, UX, originality | Clearspec plain-English brand carried through every section |

### Part 2 — Embedded App

| Requirement | Covered by |
|---|---|
| Vite frontend | Vite + React + Polaris |
| Node.js backend | Express |
| Drizzle ORM | All queries + custom Drizzle/MySQL session-storage adapter |
| OAuth + embedded flow | `@shopify/shopify-app-express` OAuth; App Bridge session tokens verified per call |
| MySQL, multiple related tables | 5 tables with FKs and a join table |
| Dashboard | Persona coverage cards + alerts + activity feed |
| Create/update workflow | Persona editor + spec translator |
| History/activity tracking | `activity_log` + filterable timeline |
| Logic-based feature | Coverage Score (40/40/20 weighted) + gap alerts |
| Product thinking beyond CRUD | App exists to power the storefront quiz; coverage protection; README roadmap |
