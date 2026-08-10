# UI/UX Design Prompt Template

Reusable template for directing UI/UX work on this project — fill in the brackets per screen/feature, whether it's an admin app page or a storefront section. Bakes in a few things worth keeping consistent: a user story so the *why* is locked before the *what*, real content instead of placeholder text, explicit non-goals, and a stated success criteria.

---

## User story

Write **one story per distinct interaction/screen, not one per persona.** If multiple personas/user types go through the exact same interaction (differing only in content, not in structure — e.g. all 6 storefront personas hit the same quiz-selection and result screens), that's one story, not several. Only write a separate story when the *interaction itself* genuinely differs (a merchant creating a rule vs. a merchant reviewing a dashboard are different interactions; two personas seeing the same result layout with different words are not).

> As a [persona or persona *group* — e.g. "merchant reviewing rule coverage" / "customer taking the quiz"], I want to [goal/action], so that [benefit/outcome].

## Screen / feature

[Name it — e.g. "Rule create/edit form," "Quiz result screen"]

## Who's looking at this

[Merchant using the admin app vs. customer on the storefront — tone and priorities differ, name which one]

## Personas / user variants covered *(only if this screen serves more than one)*

Don't duplicate the user story per persona — list them as a reference table instead, then pick the **contrasting extremes** (most content vs. least content) as the actual design stress-test, not all of them individually.

| Persona | Distinguishing detail | Content volume (e.g. software items) |
|---|---|---|
| [e.g. Architecture Student] | [e.g. performance tier] | [e.g. 3] |
| [e.g. Hobbyist] | [e.g. starter tier] | [e.g. 2] |

## Context already established (don't relitigate, just apply)

- Brand tone: plain-spoken, warm, "knowledgeable friend" — not a spec sheet, not gamer-aesthetic
- Priority order: [e.g. reason → tier → specs → software, or for admin: what-needs-attention → detail]
- Technical medium: [Dawn CSS custom properties / Polaris components] — no bundler, minimal JS

## Real content to use

_(not placeholder text — use actual copy/data, including a "worst case": longest text, most items, edge case. If a persona matrix is above, this is where you pull its contrasting extremes.)_

[Paste real example content here]

## States to cover

- [ ] Default / happy path
- [ ] Empty state
- [ ] Loading state
- [ ] Error / validation state

## Explicit non-goals

[What to deliberately leave out — e.g. "no extra visual flourish," "don't add fields beyond the schema," "no dark theme"]

## Success criteria

[How you'd know it worked — e.g. "a non-technical buyer feels reassured, not overwhelmed" / "a merchant can spot a coverage gap in under 5 seconds"]

## Open question / what I want your input on

[The actual thing you're unsure about — a specific layout choice, whether X or Y hierarchy reads better, etc.]
