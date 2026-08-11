# Task 2 — Theme Foundation & Branding

**Est:** 1h · **Depends on:** Task 1 · **Blocks:** Tasks 3–6

## Objective

The Clearspec design language in code: design tokens, base styles, header/footer, and the product-card snippet every page reuses. After this task, anything we render already "looks Clearspec."

## Brand recap (from design §2)

Clean white/off-white base, one accent (electric blue), generous spacing, friendly type. "Apple Store explained by a helpful friend" — NOT gamer-RGB. Voice: plain English everywhere, sentence case, no jargon.

## Steps

### 2.1 Design tokens — `assets/base.css`

```css
:root {
  --color-bg: #FAFAF8;        /* off-white */
  --color-surface: #FFFFFF;
  --color-ink: #16181D;
  --color-ink-soft: #5A6070;
  --color-accent: #2557D6;    /* electric blue */
  --color-accent-soft: #EAF0FF;
  --radius: 12px;
  --space-1: 8px; --space-2: 16px; --space-3: 24px; --space-4: 40px; --space-5: 64px;
  --font-body: -apple-system, "Segoe UI", Roboto, sans-serif;
}
```

Plus: type scale (fluid `clamp()` for h1/h2), buttons (`.btn`, `.btn--primary`, `.btn--ghost`), `.badge` (persona badges: accent-soft bg, accent text, pill radius), `.card` (surface, radius, subtle shadow, hover lift), container widths, focus-visible outlines.

Expose the accent color as a theme setting in `config/settings_schema.json` (color picker) and read it in `layout/theme.liquid` as a CSS variable override — shows real theme-builder craft.

### 2.2 Layout — `layout/theme.liquid`

- `<meta name="viewport">`, `{{ 'base.css' | asset_url | stylesheet_tag }}`
- `{% sections 'header-group' %}` / `{% sections 'footer-group' %}` (or direct `{% section %}` calls if the skeleton predates section groups)
- Mount points: `{% render 'setup-drawer' %}` placeholder (Task 5), single `<script>` tag for `global.js` with `defer`

### 2.3 Header section — `sections/header.liquid`

- Wordmark **CLEARSPEC** (styled text, no logo asset needed) + tagline in small type: "Buy the right tech. No jargon."
- Nav: Shop all · Find your setup (→ quiz page) · Build a PC (→ anatomy page)
- Cart link with item-count bubble (`{{ cart.item_count }}`)
- My Setup button (opens drawer — wired in Task 5, render disabled until then)
- Schema: menu picker, sticky on/off

### 2.4 Footer section — `sections/footer.liquid`

Trust line ("Real advice · 30-day returns · Humans on chat"), nav menu, newsletter input (decorative). Schema: menu picker, text settings.

### 2.5 Product card snippet — `snippets/product-card.liquid`

Accepts `product`. Renders:
- Image (lazy, `image_url` with widths + `srcset`), title, price
- **Plain-English benefit line** — from metafield `clearspec.benefit_line` with graceful fallback to blank (populated via app/manual metafields)
- **Persona badges** — loop `product.tags`, render tags starting with `persona:` as badges with friendly labels (map `persona:architect` → "Architecture", etc. via a `persona-label.liquid` snippet or inline case)
- "Add to My Setup" ghost button with `data-setup-add data-category="..."` attributes (reads `category:` tag; JS attached in Task 5)

## Acceptance criteria

- [ ] Theme preview shows branded header/footer on every page
- [ ] A test product renders through `product-card` with badges + benefit line (set one product's tags/metafield manually to verify)
- [ ] Accent color editable in theme customizer
- [ ] No JS errors in console; CSS only, except deferred empty `global.js`
- [ ] Commit: `feat(theme): design tokens, layout, header/footer, product card`
