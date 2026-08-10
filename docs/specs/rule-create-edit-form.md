# Filled spec: Rule create/edit form

Filled instance of `docs/ui-ux-prompt-template.md` — this is the actual build spec for `pages/rules/new.jsx` / `pages/rules/[id].jsx`, worked out in conversation before building.

---

## User story

> As a merchant creating or editing a use-case rule, I want one clear form covering everything needed for a recommendation, so that I can add or update a persona's guidance without missing data or confusion.

## Screen / feature

Rule create/edit form — `pages/rules/new.jsx`, `pages/rules/[id].jsx`, sharing one `RuleForm` component.

## Who's looking at this

Merchant, in the admin app. Efficiency-focused, not brand-voice-focused — this is a task tool, not a trust-building surface.

## Personas / user variants covered

Not persona-specific (one merchant role fills this out) — but the data entered must generically support any of the 6 storefront personas without assuming which one.

| Persona | Distinguishing detail | Content volume (software items) |
|---|---|---|
| Architecture Student | performance tier | 3 |
| Hobbyist | starter tier | 2 |

## Context already established

- Admin priority: what-needs-attention → detail, not warmth/tone
- Technical medium: Polaris components as-is, no custom CSS

## Real content to use

The 6 seeded personas already live in `app/web/constants/useCases.js` (`USE_CASE_REGISTRY`): Visual Artist, Architecture Student, Engineering Student, Teacher, Computer Science Student, Hobbyist. Field set: use-case slug/label, track, spec tier, active toggle, plain-language reason, CPU/GPU/RAM/storage summary, software recommendations (name + why, repeatable).

## States to cover

- [x] Default create (empty form)
- [x] Edit (pre-filled with existing rule)
- [x] Validation error (missing/invalid field)
- [x] Saving/loading
- [x] Destructive action — delete requires a confirmation modal before it fires

## Explicit non-goals

No persona-specific styling (form must stay generic across all personas). No multi-step wizard — single scrollable form fits merchant efficiency better than a guided flow here.

## Success criteria

A merchant can create or edit a rule accurately in one pass, can't end up with an orphaned rule (mismatched slug) or an ambiguous duplicate, and can't lose data to an accidental delete click.

## Decisions (resolved — was "open questions")

1. **Field order:** natural fill sequence, not grouped-by-data-category. Label → auto-suggested slug (derived, not manually typed) → Track/Tier → Reason → Specs (CPU/GPU/RAM/Storage) → Software list → Active toggle last (as a final "ready to publish" step).
2. **Slug/label input:** dropdown restricted to the 6 `USE_CASE_REGISTRY` personas, not free text. Guarantees every rule actually matches something the quiz shows — no typo'd, orphaned rules. Trade-off accepted: can't add a 7th persona through this form without also making the registry editable — noted as a future improvement in `APP_DECISIONS.md`.
3. **Validation (hard requirements, blocking save), beyond required-fields-present:**
   - Block creating/reactivating a rule for a use case that already has an active rule (prevents ambiguous duplicates)
   - Require at least 1 software recommendation (ties to the "hardware + software bundled" originality angle)
   - Require all 4 spec-summary fields filled in (ties to the "plain-language spec translation" originality angle)
4. **Delete:** confirmation modal required before the delete actually fires.
