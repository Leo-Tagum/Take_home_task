# Task 4 — Standout Feature #1: Profession Finder Quiz

**Est:** 1h · **Depends on:** Task 3

## Objective

The hero feature: a shopper answers 3 short questions in plain English and gets personal recommendations. Pure client-side (Liquid section + one vanilla JS file), powered by the same `persona:` / `budget:` / `mobility:` tags the app manages.

## Steps

### 4.1 Page + section — `templates/page.quiz.json` + `sections/quiz.liquid`

Create a page "Find your setup" in admin using template `page.quiz`. The section (CUSTOM SECTION #4) renders the quiz shell:

- Schema **blocks = the 6 personas** (emoji, label, sub-line, tag value e.g. `persona:architect`) so the merchant controls quiz options from the customizer — consistent with "real sections, not hardcoded."
- Questions 2 and 3 are static in the section markup (their answers are universal):
  - **Q2 Where will you use it?** — "At my desk" (`mobility:desktop-ok`) / "Everywhere I go" (`mobility:portable`) / "Bit of both" (`mobility:portable`)
  - **Q3 What's your budget?** — "Under $800" (`budget:low`) / "$800–$1,500" (`budget:mid`) / "$1,500+" (`budget:high`)
- Markup: one `<fieldset>` per question, progress dots, Back button. CSS shows one step at a time via a `data-step` attribute on the wrapper.

### 4.2 Logic — `assets/quiz.js`

- State: `{ persona, mobility, budget }`; advance on answer click; progress dots update; Back decrements.
- **Answer→tag mapping lives in one pure function** (`mapAnswersToTags(state) → string[]`) — exported/structured so Task 10 can unit-test it.
- On finish:
  1. `localStorage.setItem('clearspec:persona', persona)` (+ budget) — powers Tasks 5/6 and collection highlighting.
  2. Fetch recommendations via the **Section Rendering API**: `GET /collections/all/{persona-tag}?section_id=quiz-results` — parse returned HTML, take the first 3 product cards.
  3. Render results: "Here's what fits you" + the 3 cards, each with a *Why this fits you* line (the `benefit_line` metafield already on the card), + button "See all matches" → `/collections/all/{persona-tag}`.
- Budget refinement: client-side, prefer cards whose `budget:` tag matches; if fewer than 3 remain, fall back to persona-only and say "Closest matches for your budget."

### 4.3 Results section — `sections/quiz-results.liquid`

Tiny section that renders product cards for the requested collection view — exists solely as the Section Rendering API target. Reuses `product-card`.

### 4.4 Failure modes (design §4)

- Fetch fails or 0 products for a persona → friendly fallback: "We're still stocking picks for you — browse all computers" + link. Never an empty screen.
- `localStorage` unavailable (private mode) → quiz still completes and links out; personalization silently off.

## Acceptance criteria

- [ ] Quiz completes in ≤ 30 seconds; one question at a time; Back works; progress dots correct
- [ ] Results show up to 3 real products matching the chosen persona, with benefit lines
- [ ] Persona persisted in localStorage; collection page pill highlights afterward
- [ ] Zero-product persona shows the friendly fallback
- [ ] Home hero CTA → quiz page → results → collection: full path works
- [ ] Commit: `feat(theme): profession finder quiz (standout #1)`
