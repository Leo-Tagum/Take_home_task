# Task 6 — Standout Feature #2: "Anatomy of a PC" Hotspot Explorer

**Est:** 1h · **Depends on:** Task 3 · **Shrink target if behind schedule:** static hotspots (no persona personalization); **cut entirely only if the day collapses** — quiz already satisfies the standout requirement

## Objective

A shoppable hotspot image: a full built PC photo with pulsing dots; hover explains each part in plain English, click goes shopping for that part — persona-filtered if the shopper took the quiz. Made for the "teen PC-building beginner" persona; the most photogenic section for the README.

## Steps

### 6.1 Section — `sections/anatomy-explorer.liquid` (CUSTOM SECTION #5)

- Settings: heading ("What's inside a PC?"), sub-line, `image_picker` for the PC photo.
- **Blocks (max 10) = one dot each:**
  - `x` / `y`: range settings 0–100 (%) — merchant positions dots visually in the customizer
  - `title`: "Graphics card (GPU)"
  - `plain`: "The part that draws everything on screen. This is what makes 3D software and games run smoothly."
  - `spec`: optional muted tech line ("e.g. RTX 4060, 8GB")
  - `link`: URL setting (collection or product, e.g. `/collections/graphics-cards`)
- Markup: `position:relative` image wrapper; each dot `position:absolute; left:{{ block.settings.x }}%; top:{{ block.settings.y }}%` with `{{ block.shopify_attributes }}` (so the customizer highlights blocks correctly).

### 6.2 Interaction — `assets/anatomy.js` + CSS

- Dots: accent-colored, soft pulse animation, `<button>` elements (keyboard focusable).
- Tooltip on hover **and** focus: title + plain text + spec + "Shop this part →". One tooltip element repositioned per dot; flips side near viewport edges; on touch, first tap opens tooltip, its link navigates.
- **Persona twist:** on click/navigate, if `localStorage['clearspec:persona']` exists append `/{persona-tag}` (tag-filtered collection URL) and add a "Recommended for you" line in the tooltip. Wrapped in try/catch — silently plain when unavailable.
- Respect `prefers-reduced-motion`: disable pulse.

### 6.3 Placement + content

- Add section to Home (below persona picker) **and** create page "Build a PC" (`page.anatomy.json`) linked from header nav.
- Source one good labeled PC interior image (open-license from Unsplash/Pexels; credit in README). Configure 6–8 dots: CPU, GPU, RAM, storage, motherboard, PSU, cooling, case fans.
- Ensure matching collections exist (graphics-cards, memory, storage… — create as automated collections by `category:` tag).

## Acceptance criteria

- [ ] Dots positioned via customizer sliders; tooltips correct on hover, focus, and touch
- [ ] Click-through lands on the right collection; persona-filtered after taking the quiz
- [ ] Keyboard accessible; reduced-motion respected; no layout shift on image load (aspect-ratio box)
- [ ] Section is block-driven — adding/removing dots in customizer just works
- [ ] Commit: `feat(theme): anatomy hotspot explorer (standout #2)`
