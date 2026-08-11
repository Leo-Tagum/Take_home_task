# Task 10 — Logic Tests, Seed Data, Polish, READMEs

**Est:** 1h (protect this hour — presentation is a graded surface) · **Depends on:** all previous

## Objective

The Coverage Score as a tested pure module, believable demo data, and READMEs that make the product thinking explicit for the panel (creativity, product thinking, UI/UX, code quality, architecture).

## Steps

### 10.1 Coverage Score module + tests — `app/web/logic/coverage.js`

Extract as a pure function (no DB, no API — takes plain data in, returns score + alerts):

```
coverageScore({ persona, products }) → { score: 0-100, breakdown: { breadth, budgetFit, freshness }, alerts: [string] }
```

- Breadth 40%: 0 products → 0; linear to full marks at 5+
- Budget fit 40%: fraction of the persona's budget range covered by assigned product prices (bucketed low/mid/high of the range); empty range edge case → treat as full
- Freshness 20%: fraction of assigned products still ACTIVE and in stock
- Alerts: plain-English strings on threshold breaches (no products; a budget bucket empty — name the bucket and consequence; unavailable products assigned)

**Tests (vitest, `npm i -D vitest`):** empty persona → 0 + alert; full healthy persona → 80+; the "$3,000-rigs-only gamer" case → budget alert names the empty low bucket; archived product decays freshness; weights sum correctly. ~8 cases.

### 10.2 Quiz mapping test — `theme/tests/quiz-mapping.test.js`

`mapAnswersToTags` from Task 4 lives in a plain module (`assets/quiz.js` structured so the pure function is importable, or duplicated in a tiny `quiz-logic.js`). Vitest cases: each persona maps to its tag; mobility "both" → portable; unknown budget → no budget tag (never a broken filter URL). ~5 cases. One shared root `package.json` script: `npm test` runs both suites.

### 10.3 Seed data pass (dev store)

Round out to ~14 products so every persona has ≥2 matches and every setup category exists: laptops (budget/mid/high), desktop PC, GPU, monitor ×2, keyboard, mouse, headset, webcam, RAM, SSD. Consistent tags (`persona:*`, `category:*`, `budget:*`), prices matching persona budget ranges, `benefit_line` metafields on all, spec translations (via the app!) on at least 4 hero products. Placeholder images from open-license sources (credited). Leave ONE persona deliberately weak so the dashboard demos a live alert.

### 10.4 Final QA sweep — the demo path

Run the story an evaluator will follow, fix what breaks:
1. Storefront: home → quiz → results → product (spec translations visible) → Add to My Setup → anatomy page → hotspot click (persona-filtered) → cart (setup nudge) 
2. Admin: dashboard (scores + the planted alert) → fix the weak persona via editor → score improves → activity log shows the trail
3. Uninstall/reinstall app once to prove OAuth is solid. Console clean of errors on both surfaces.

### 10.5 READMEs + screenshots

- **Root README**: the product story (why plain-English retail, why the app powers the theme), monorepo map, evaluation-criteria mapping table (criterion → where to look), setup quickstart, **"What I'd build next"** roadmap: full customer profiles + upgrade-path recommendations (the original ambition, framed as v2), quiz analytics into the app, compatibility checking.
- **theme/README**: section inventory (5 custom sections, 2 standout features), Skeleton-scaffold transparency note, screenshots/GIFs: quiz flow, hotspot hover, My Setup drawer, spec translations.
- **app/README**: architecture diagram (mermaid: iframe/App Bridge → Express → MySQL + Shopify API), schema ERD (mermaid), OAuth + session-token explanation in plain English (on brand), screenshots: dashboard with alert, translator with sync badge, activity log.
- Final commit + push to GitHub; verify the repo renders cleanly (images load, mermaid renders).

## Acceptance criteria

- [ ] `npm test` green: coverage-score + quiz-mapping suites
- [ ] Demo path (10.4) runs clean end-to-end on the dev store
- [ ] All three READMEs written with real screenshots; roadmap section present
- [ ] Requirements traceability (design §6) spot-checked line by line — every row demonstrably true
- [ ] Pushed to GitHub with a sensible commit history
