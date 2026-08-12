# "My Build" — design

## Context

Clearspec already ships "My Setup": a localStorage-only checklist for assembling a
complete desk (computer + 5 peripheral categories). The store also carries individual
PC-building components — CPU, GPU, Case, Storage, PSU, RAM, Cooler, Fan — tagged with
`category:` values that fall outside My Setup's 6 slots by design (see
`snippets/setup-add-button.liquid`'s disabled-reason caption, shipped 2026-08-12).
That caption is correct, not a bug, but it leaves PC-building shoppers with no
equivalent tracker of their own. This document designs "My Build": a second,
independent checklist scoped to those 8 part categories.

## Decisions

- **Separate drawer + header button**, not a combined My Setup/My Build drawer.
  Setup and Build are different shopper intents that never compete for the same
  product, so there's no shared state to reconcile — keeping them separate keeps
  each drawer simple.
- **Pure checklist, no cart integration.** Matches My Setup's current scope exactly
  (no accounts, no backend, no bulk add-to-cart). A "add all 8 to cart" action is a
  distinct feature that would need a new AJAX cart code path this theme doesn't have
  yet — explicitly out of scope for this version.
- **One slot per category** (8 total), same swap-on-add behavior as My Setup. Real
  builds sometimes want multiple RAM sticks or fans, but that's a data-model and UI
  scope increase (list-per-category instead of one-per-category) deferred until it's
  actually needed.
- **No backend.** Purely Liquid + JS + `localStorage`, same as My Setup. Nothing in
  `app/web` (the Persona Manager backend) is touched.
- **Each product shows exactly one relevant button.** Parts-category products
  (cpu/gpu/case/storage/psu/ram/cooler/fan) get a working "Add to My Build" button;
  setup-category products keep "Add to My Setup"; anything else still shows a
  disabled button with an explanatory caption — same honesty principle as the
  2026-08-12 fix, now covering two features instead of one.
- **Decoupled implementation, deliberate small duplication.** `assets/my-build.js` is
  a structural copy of `assets/my-setup.js` (own delegated click listener, own
  `storageSupported()` guard, own `clearspec:build` storage key) rather than a shared
  abstraction. Keeps each feature simple to reason about independently, consistent
  with how this codebase already prefers explicitness over premature abstraction.

## Data model

Storage key: `clearspec:build` (fully separate from `clearspec:setup` — clearing one
never touches the other).

```js
{
  cpu: null,
  gpu: { handle, title, url, image },
  case: null,
  storage: null,
  psu: null,
  ram: null,
  cooler: { handle, title, url, image },
  fan: null,
}
```

Slot keys/labels (`CPU`, `GPU`, `Case`, `Storage`, `PSU`, `RAM`, `Cooler`, `Fan`) are
defined once in `snippets/build-drawer.liquid`'s Liquid, read back by
`my-build.js` off `data-build-slot`/`data-build-slot-label` — same pattern
`setup-drawer.liquid` already uses for My Setup's 6.

## Files

**New:**
- `theme/snippets/build-drawer.liquid` — 8-slot `<dialog>`, structural copy of
  `setup-drawer.liquid`.
- `theme/assets/my-build.js` — structural copy of `my-setup.js`: `handleAdd`/
  `handleRemove`/`handleClear`, toast, peek, own storage-unavailable guard
  (`no-build-storage` class, parallel to `no-setup-storage`).

**Changed:**
- `theme/snippets/setup-add-button.liquid` → renamed `product-tracker-button.liquid`.
  Category-aware: routes to a working My Setup button, a working My Build button, or
  a disabled button with a feature-specific caption, based on which allow-list (if
  either) the product's `category:` tag matches.
- `theme/sections/product-main.liquid`, `theme/snippets/product-card.liquid` — render
  call updated to the renamed snippet (no other changes; the snippet's contract
  stays `{ product, wrapper_class }`).
- `theme/layout/theme.liquid` — add `{% render 'build-drawer' %}` alongside the
  existing `{% render 'setup-drawer' %}`.
- `theme/sections/header.liquid` — add a second trigger button ("My Build",
  `data-build-open`) next to the existing "My Setup" pill.
- `theme/assets/base.css` — new `.build-*` rules mirroring `.setup-drawer`/
  `.setup-toast`, kept as separate selectors (not shared/renamed generic classes)
  to avoid touching working My Setup CSS for this change.

## Error handling

Same posture as My Setup: `my-build.js` checks `storageSupported()` once at load; if
`localStorage` is unavailable, it adds `no-build-storage` to `<html>` (CSS hides every
`[data-build-add-wrapper]`/`[data-build-open]`) and does nothing else — no error
shown, rest of the page unaffected. Corrupt/unparseable saved state is caught and
discarded (start clean) rather than thrown, same as My Setup's `hydrateState()`.

## Testing / verification

- `npm test` (existing 21 tests) should stay green — no tested logic module is
  touched.
- Manual QA per category: a cpu/gpu/case/storage/psu/ram/cooler/fan product shows a
  working "Add to My Build" button (product page + product cards); a
  computer/monitor/keyboard/mouse/headset/webcam product still shows "Add to My
  Setup" unchanged; a product with neither tag shows the disabled+captioned state
  naming the right feature.
- Add/swap/remove/clear all 8 My Build slots; confirm toast + peek match My Setup's
  feel; confirm `clearspec:build` and `clearspec:setup` never interfere with each
  other in `localStorage`.
- Confirm the live "Clearspec" theme gets this pushed the same way the 2026-08-12 fix
  was (this store's live theme has previously drifted from the repo — verify before
  assuming a deploy is current).
