# Clearspec — Task Breakdown

Source design: [`../2026-08-11-clearspec-design.md`](../2026-08-11-clearspec-design.md)

Execute in order. Theme tasks (2–6) and app tasks (7–9) are independent of each other after Task 1, so they can be interleaved if one gets blocked (e.g. OAuth fights back → switch to theme work while debugging).

| # | Task | Est. | Depends on |
|---|------|------|------------|
| 1 | [Environment & project scaffolding](task1.md) | 1h | — |
| 2 | [Theme foundation & branding](task2.md) | 1h | 1 |
| 3 | [Core pages: Home, Collection, Product, Cart](task3.md) | 1.5h | 2 |
| 4 | [Standout #1: Profession Finder quiz](task4.md) | 1h | 3 |
| 5 | [My Setup drawer](task5.md) | 0.5h | 3 |
| 6 | [Standout #2: Anatomy of a PC hotspot explorer](task6.md) | 1h | 3 |
| 7 | [App backend: OAuth, Drizzle schema, API](task7.md) | 2h | 1 |
| 8 | [App frontend: dashboard, coverage, alerts](task8.md) | 1.5h | 7 |
| 9 | [App workflows: persona editor, spec translator, activity log](task9.md) | 1.5h | 8 |
| 10 | [Logic tests, seed data, polish, READMEs](task10.md) | 1h | all |

**Total: ~12h** — tight for one day. Cut order if time runs short (from the design doc): theme polish first, never app functionality. Task 6 is the first candidate to drop to "static hotspots, no persona personalization"; Task 5 can shrink to "drawer with saved items, no category checklist."

**Definition of done for the whole project:** every requirement row in design doc §6 (Requirements Traceability) demonstrably works on the dev store, and the READMEs from Task 10 exist with screenshots.
