# Task 3 — Core Pages: Home, Collection, Product, Cart

**Est:** 1.5h · **Depends on:** Task 2 · **Blocks:** Tasks 4–6

## Objective

All four required pages working end-to-end with Clearspec's persona-aware UX. This task also delivers 3 of the 5 custom sections (persona picker, spec translations, trust strip) — the minimum requirement is met after this task alone.

## Steps

### 3.1 Home — `templates/index.json`

Section order: hero → persona picker → featured products → trust strip.

**`sections/hero.liquid`** — headline ("Buy the right tech. No jargon."), subline, primary CTA "Find your setup →" (links to quiz page), secondary CTA "Shop all". Schema: heading/sub/CTA text+link settings, optional background image.

**`sections/persona-picker.liquid`** — CUSTOM SECTION #1. Grid of 6 clickable cards. Each **block**: emoji/icon text, label ("I design buildings"), sub-line ("Architecture student"), collection or URL link (to persona-filtered collection, e.g. `/collections/all/persona-architect`). Schema: heading, up to 8 blocks. Hover lift + accent border.

**`sections/featured-products.liquid`** — collection picker setting, renders 4–8 `product-card`s in a grid. (Near-free reuse of Task 2's card.)

**`sections/trust-strip.liquid`** — CUSTOM SECTION #3. Horizontal band, 3–4 blocks of icon + short text ("No jargon", "Real advice", "30-day returns"). Schema-driven.

### 3.2 Collection — `templates/collection.json` + `sections/collection-grid.liquid`

- Grid of `product-card`s with pagination (`{% paginate collection.products by 12 %}`)
- **Persona filter pills** across the top: loop the 6 personas; each pill links to `/collections/[handle]/persona-X` (Shopify's built-in tag filtering). Highlight active pill via `collection.current_tags`. "All" pill clears.
- If `localStorage` has a quiz persona (Task 4), a small JS snippet highlights "Recommended for you" on the matching pill — progressive enhancement only.
- Empty state: "No matches here yet — browse all computers" + link (never a dead end; design §4).

### 3.3 Product — `templates/product.json`

**`sections/product-main.liquid`** — media gallery (simple: featured image + thumbnails), vendor, title, price, variant selector (`{% form 'product' %}` with select per option), quantity, Add to cart, "Add to My Setup" button. Persona badges under the title.

**`sections/spec-translation.liquid`** — CUSTOM SECTION #2, the "What this means for you" block. Reads metafield `clearspec.spec_translations` (JSON: `[{ "spec": "RAM", "value": "16GB DDR5", "plain": "Keeps 30+ tabs and big design files open without slowing down" }]`). Renders rows: plain-English sentence large, technical value small and muted beneath — jargon is available but demoted. If metafield empty: render nothing (section disappears cleanly). This metafield is written by the Persona Manager app (Task 9).

### 3.4 Cart — `templates/cart.json` + `sections/cart-main.liquid`

- Line items: image, title, price, quantity +/- (`{% form 'cart' %}` + links or a small JS fetch to `/cart/change.js`), remove, subtotal, checkout button
- **"Your setup so far" nudge**: placeholder `<div data-setup-nudge>` — populated by Task 5's JS (shows which of the 6 setup categories the cart + My Setup cover). Static fallback text until then.
- Empty cart state: friendly copy + "Find your setup" CTA into the quiz.

### 3.5 Demo data (minimum for development)

Create ~8 products in the dev store admin (enough to develop against; full seed in Task 10): 3 laptops, 1 desktop, monitor, keyboard, mouse, headset. Tag each with `persona:*` (from the 6), `category:*` (computer/monitor/keyboard/mouse/headset/webcam), `budget:low|mid|high`. Add `clearspec.benefit_line` metafield to at least 3.

## Acceptance criteria

- [ ] All four pages render with real products and Clearspec styling
- [ ] Persona pills filter the collection via tags; active state correct; empty state friendly
- [ ] Spec-translation section renders the JSON metafield on a product that has it, disappears on one that doesn't
- [ ] Add to cart → cart page → checkout button works
- [ ] Commit: `feat(theme): home, collection, product, cart + persona picker, spec translations, trust strip`
