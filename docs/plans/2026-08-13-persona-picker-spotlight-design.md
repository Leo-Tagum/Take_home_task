# Persona-picker spotlight redesign

**Date:** 2026-08-13 · **Status:** Validated through collaborative brainstorming · **Scope:** `theme/sections/persona-picker.liquid` only

## Why

The home page's "What do you do?" section (`persona-picker.liquid`) was a grid of 6 link-out cards: icon, label, subline, arrow, one click straight to a persona-filtered collection. It worked but told the shopper nothing about *why* a persona needs what it needs before asking them to click through.

The request was to borrow the visual language of a reference "tabbed profile card" component (About/Experience/Contact tabs, avatar, blurred cover photo) — not its literal content — and repurpose it so each persona explains itself before sending the shopper to shop. Along the way we added a second idea: the section's backdrop photo should crossfade to match whichever persona is currently focused, echoing the reference card's blurred-cover-behind-a-crisp-card look.

## What's changing

Three tabs replace About/Experience/Contact, all reachable from a single **shared spotlight card** rather than 6 independently-tabbed cards:

1. **Who you are** — persona identity blurb (e.g. "You're modeling buildings in Revit or SketchUp…")
2. **What you need** — plain-English hardware reasoning tied to their software (e.g. "AutoCAD leans hard on your GPU, CPU, and RAM…")
3. **Shop** — a CTA button that replaces the old card's direct link; the click-through-to-collection behavior is preserved, just relocated here

**Revision (same day):** the first pass used a side-by-side rail of 6 buttons next to a plain content box. That undersold the ask — the reference wasn't just tab content, it was a whole card anatomy (blurred cover band, circular avatar bubble, name/title overlaid on the cover, underline tabs, a full-width CTA). The section now shows **one profile-style card at a time**, centered, with that anatomy reproduced directly (`.persona-card__cover`/`__avatar`/`__identity`/`__tabs`/`__body`). Below it, a row of small icon **dots** (one per persona, no visible text) replaces the rail as the switcher. Hovering or focusing a dot:

**Revision 2 (same day):** "What you need" no longer shows a paragraph inside the card. Clicking that tab now animates the card visually left (a side-effect of it being centered as a flex pair with a second panel once that panel's width stops being zero — no explicit transform) while a separate **programs panel** slides/fades in beside it, listing up to 3 real programs the persona uses (uploaded icon + name + short description each), each pulled from 3 new fixed field groups per persona block. The panel's `id` carries the same `persona-panel-needs-*` id the tab's `aria-controls` already pointed at — the ARIA relationship just moved with the content. Populating the 3 rows still goes through the same shared-card `show()` function (extended, not replaced) since there's still only one card in the DOM; only the open/close motion is new, and that part is pure CSS transition off a `.is-open` class JS toggles — mobile-first, animating `max-height` under 900px and `width` above it, matching the breakpoint `hero.liquid`/`product-main.liquid` already use for their own two-column layouts.
- crossfades the card's own cover band **and** the full-bleed section backdrop to that persona's photo (same source image, two treatments — larger/dimmer for the backdrop, tighter/more saturated for the cover band, both via a shared `makeCrossfader()` helper)
- repopulates the card's icon/name/subline and all 3 tab panels

Leaving the dots (pointerleave past a short grace period / focusout past the section / outside tap / Escape) resets back to a **default persona** — the shopper's own quiz answer (`clearspec:persona` in localStorage) when it matches one of the blocks, otherwise the first block. The active tab does *not* reset — only which persona's content is showing. The grace period (300ms, cancelled the moment the pointer reaches the card) exists so moving from a dot down to the card's Shop button doesn't get yanked back to the default mid-move.

## Reused patterns (no new idioms invented)

This follows three existing conventions closely rather than inventing new ones:

- **Single shared element, JS repopulates via `data-*` attributes** — exactly `hotspot.js` + `hotspot-figure.liquid`'s tooltip pattern (`assets/hotspot.js:58-100`). The card is one static DOM subtree; the dot buttons carry `data-identity`, `data-needs`, `data-cta-label`, `data-cta-link`, `data-bg` attributes that JS reads on hover/focus and writes into the card via `textContent`/`hidden` toggles. No per-persona DOM duplication, no Liquid-generated CSS selectors keyed by block id.
- **Show/hide/reset event wiring** — copied from `hotspot.js:132-176` almost verbatim: `pointerenter` (mouse-only) + `focus` to activate, `pointerleave` + `focusout` (checking `relatedTarget`) + outside `pointerdown` + `Escape` to reset.
- **Full-bleed background layer** — `custom-section.liquid`'s `.full-width` + `.shopify-section`'s content-grid mechanism (`critical.css:94-117`), with two stacked `<img>` layers (not one per persona) whose opacity swaps on change — a standard vanilla-JS crossfade technique, avoiding loading/holding 6 images at once.
- **localStorage read** — same guarded `try/catch` getter every other file uses (`hotspot.js:30-36`, `my-setup.js`, `collection-grid.liquid`), reading the existing `clearspec:persona` key. Persona-picker only *reads* it; nothing new writes to it.
- **Design tokens** — `--ease`, `--color-surface`/`--radius`/`--shadow-card`, `--space-*` only; no new colors/shadows/easing curves.

## New: first real tabs widget in the theme

The 3-tab spotlight uses a proper ARIA tabs pattern (`role="tablist"/"tab"/"tabpanel"`, `aria-selected`, roving tabindex, Left/Right/Home/End) — the theme's quiz uses a linear wizard (`data-step`) instead, which doesn't fit here since these 3 panels aren't sequential. Rail buttons use `aria-current="true"` on whichever is active (semantically "current selection among a set"), not `aria-selected` (reserved for the tabs).

## Schema changes

**New block settings** (persona blocks): `background_image` (image_picker, falls back to a neutral gradient if unset), `identity_text` (textarea), `needs_text` (textarea), `cta_label` (text, default "Shop your picks"). Existing `icon`/`label`/`subline`/`link` unchanged — `link` still targets the persona-filtered collection and now also drives the Shop tab's CTA `href`.

**New section settings**: `tab_label_identity`, `tab_label_needs`, `tab_label_shop` (text, structural — same across all personas, editable like `heading`/`subheading`).

Presets updated with full copy for the 6 existing personas (beginner, architect, video-editor, student, teacher, gamer — same slugs `collection-grid.liquid` already uses).

## Explicitly out of scope

- No per-persona recommended-*products* list in the Shop tab, just the CTA button.
- No new `assets/*.js` file — interaction logic lives in an inline `{% javascript %}` block (matches `collection-grid.liquid`'s scope: DOM wiring only, nothing pure/testable like `quiz-logic.js`).
- No behavior change to `clearspec:persona` — still read-only here.
