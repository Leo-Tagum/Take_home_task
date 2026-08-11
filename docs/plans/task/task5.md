# Task 5 — My Setup Drawer (light profile)

**Est:** 0.5h · **Depends on:** Task 3 (product cards, cart) · **Shrink target if behind schedule:** drop the category checklist, keep a plain saved-items drawer

## Objective

A localStorage "profile-lite": shoppers save products into a 6-slot setup checklist available on every page. No accounts, no backend — the deliberately scoped-down version of the original profile/upgrade-path idea (full version goes in the README roadmap).

## Steps

### 5.1 Drawer markup — `snippets/setup-drawer.liquid`

Rendered once in `layout/theme.liquid`. Slide-out panel (right side, CSS transform, `aria-hidden` toggling, Esc + overlay click to close). Contents:

- Header: "My Setup" + progress ("4 of 6 covered")
- Six fixed category slots: Computer, Monitor, Keyboard, Mouse, Headset, Webcam. Each slot renders either the saved product (thumb, title, link, remove ×) or an empty state ("Not picked yet — see options →" linking to `/collections/{category}`, with `/{persona-tag}` appended when a quiz persona exists)
- Footer: "Clear setup" text button

Header button (Task 2) gets its `data-setup-open` wiring + a count bubble.

### 5.2 Logic — `assets/my-setup.js`

- Storage key `clearspec:setup` → `{ computer: {handle,title,url,image}, monitor: null, ... }`
- Event delegation on `[data-setup-add]` buttons (product cards + product page). Button carries `data-category` (from the product's `category:` tag), `data-handle`, `data-title`, `data-url`, `data-image`.
- Add → fill slot (overwrite allowed, toast "Swapped your monitor"), update count bubble + progress, brief drawer peek animation.
- Remove/Clear → update storage + re-render. All rendering is a single `renderDrawer()` from state — no DOM state drift.
- `localStorage` unavailable → buttons hide themselves; site unaffected (design §4).

### 5.3 Cart nudge — activate `[data-setup-nudge]` from Task 3

On the cart page: read setup + cart line items (categories inferred from a `data-category` attr rendered on each line item row). Show: "Your setup so far: ✓ Computer ✓ Monitor · Missing: Keyboard, Mouse…" with links to those category collections (persona-filtered when available). If nothing saved and cart has items: gentle "Building a full setup? Take the 30-second quiz."

## Acceptance criteria

- [ ] Add to My Setup from a card and from a product page → correct slot fills; count bubble updates
- [ ] Drawer opens/closes with button, Esc, overlay; keyboard focus trapped while open
- [ ] Progress "n of 6" correct; empty slots link to category collections (persona-aware after quiz)
- [ ] Survives reload; Clear works; cart nudge reflects both cart + saved setup
- [ ] Commit: `feat(theme): my setup drawer + cart nudge`
