# Filled spec: Storefront quiz, recommendation, and shop-wide highlight

Filled instance of `docs/ui-ux-prompt-template.md`. Per the template's own rule, this covers **three distinct interactions**, not one — they're related and sequential, but structurally different, so each gets its own user story below.

---

## User stories

1. **Landing + quiz entry**
   > As a customer landing on the store, I want to be asked what I'll use the computer for instead of browsing a generic product grid, so that I get a relevant starting point instead of guessing.

2. **Recommendation results screen**
   > As a customer who's answered the quiz, I want one clear recommendation with the reason stated in plain language first, so that I trust it without needing to understand technical specs.

3. **Shop-wide highlight while browsing**
   > As a customer continuing to browse after seeing my recommendation, I want products that match what was recommended to me to stand out elsewhere in the store, so that I don't lose track of what's actually relevant to me.

## Screen / feature

- Landing page quiz entry point
- Recommendation results screen (**renamed from "dashboard"** — that name is already taken by the merchant-facing admin Dashboard; calling this "Your recommendation" instead avoids confusion in code, docs, and the presentation)
- Collection/Product page highlight treatment for recommended-for-you items

## Who's looking at this

Customer, on the storefront. Warm/reassuring tone — not efficiency-first the way the admin app is.

## Personas / user variants covered

All 6 registry personas hit the same screens/interactions — content varies, structure doesn't. Contrasting extremes for stress-testing:

| Persona | Distinguishing detail | Content volume |
|---|---|---|
| Architecture Student | performance tier | 3 software items |
| Hobbyist | starter tier | 2 software items |

## Context already established

- Brand tone: plain-spoken, warm, "knowledgeable friend" — not gamer-aesthetic. This directly governs the highlight-style resolution below.
- Priority order: reason → tier → specs → software
- One adaptive results template (not per-persona designs) — still applies here
- Device type (Laptop/PC): proposed as a **routing-only** choice — see open item below, not yet confirmed

## Real content to use

Architecture Student: "Handles Revit and Twinmotion comfortably," performance tier, software = Revit/Twinmotion/AutoCAD. Hobbyist: "Plenty for browsing, streaming, and everyday use," starter tier, software = Chrome/Spotify. (Full data in `app/web/db/seed.js`.)

## States to cover

- [ ] Landing (default)
- [ ] Quiz mid-progress (each question step)
- [ ] Result found (successful match)
- [ ] Result fallback (metafield hasn't synced yet — graceful empty state, already decided)
- [ ] Browsing with highlight applied vs. not applied

## Explicit non-goals

- No literal game-loot "Epic skin" glow — resolved to a tasteful brand-toned badge/border instead
- No budget or multi-select question (already decided out of scope)
- No device-type content duplication — same recommendation content regardless of device type (routing-only, confirmed)
- No loyalty/upgrade feature in this build — documented separately in `APP_DECISIONS.md` as a future improvement, not attempted now

## Success criteria

A non-technical buyer completes the quiz and understands their recommendation without needing to ask "wait, what does that mean." Continuing to browse afterward, they can tell which products are "for them" without re-reading everything on the page.

## Decisions (all resolved)

1. **Naming:** results screen is "Your recommendation," not "dashboard" — avoids clash with the admin app's Dashboard.
2. **Software presentation:** shown as cards, not a plain list — matches the "software gets real screen space" brand decision.
3. **Highlight style:** softened to brand tone — a "Recommended for you" badge/border in the established warm palette, not a game-rarity glow.
4. **Device type (Laptop/PC) — confirmed: routing-only.** The recommendation itself (reason, specs, software) stays exactly what the persona-driven rule produces; picking "Laptop" or "Desktop" only changes which tagged collection the "Shop now" button links to. No duplicated content per device type, no schema change to the `rules` table. **Real consequence to build for:** this doubles the collection count (8 instead of 4 — one per tier × device type), since we're keeping the earlier decision to use tag-based automated collections rather than depending on Search & Discovery filtering. Products need a second tag dimension (`type-laptop` / `type-desktop`) alongside the existing tier tag.
5. **Loyalty/upgrade feature:** documented in `APP_DECISIONS.md` as a future improvement with a real schema sketch — not built in this pass.
