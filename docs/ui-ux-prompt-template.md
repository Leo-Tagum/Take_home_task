# UI/UX Design Prompt Template

Reusable worksheet for directing UI/UX work on this project — fill in the brackets per screen/feature, whether it's an admin app page or a storefront section. Every section below has a short guide explaining *why it exists* and *how to fill it well*, based on how it actually played out running through it for the Rule create/edit form.

**How to use this:** fill it out in a conversation, not alone — describe the screen in your own words, and work through each section together so misunderstandings get caught before anything gets built, not after.

---

## User story

**Why this exists:** locks the *why* before the *what*. Every later section should be justifiable against this one sentence — if a design choice doesn't serve the user story, that's a sign it's scope creep, not a good idea.

**How to fill it:** write **one story per distinct interaction/screen, not one per persona.** If multiple personas/user types go through the exact same interaction (differing only in content, not in structure — e.g. all 6 storefront personas hit the same quiz-selection and result screens), that's one story, not several. Only write a separate story when the *interaction itself* genuinely differs (a merchant creating a rule vs. a merchant reviewing a dashboard are different interactions; two personas seeing the same result layout with different words are not).

> As a [persona or persona *group* — e.g. "merchant reviewing rule coverage" / "customer taking the quiz"], I want to [goal/action], so that [benefit/outcome].

## Screen / feature

**Why this exists:** names and scopes the conversation to one concrete thing. Without it, discussion drifts across multiple screens at once and nothing gets fully resolved.

[Name it — e.g. "Rule create/edit form," "Quiz result screen"]

## Who's looking at this

**Why this exists:** different audiences want different things from the same kind of screen. On this project specifically: the **admin app** is for a merchant who wants efficiency and clarity (task tool) — the **storefront** is for a non-technical customer who wants warmth and reassurance (trust-building surface). Conflating the two produces a screen that serves neither well (e.g. an admin form with marketing copy, or a storefront page that reads like a data table).

[Merchant using the admin app vs. customer on the storefront — name which one]

## Personas / user variants covered *(only if this screen serves more than one)*

**Why this exists:** stops the user-story section from being duplicated six times when it doesn't need to be.

**How to fill it:** list variants as a reference table, not separate stories, then pick the **contrasting extremes** (most content vs. least content) as the actual design stress-test — e.g. when we built the rule form, the real question wasn't "does this work for all 6 personas" but "does it still work generically for *any* of them without assuming which one."

| Persona | Distinguishing detail | Content volume (e.g. software items) |
|---|---|---|
| [e.g. Architecture Student] | [e.g. performance tier] | [e.g. 3] |
| [e.g. Hobbyist] | [e.g. starter tier] | [e.g. 2] |

## Context already established (don't relitigate, just apply)

**Why this exists:** stops re-deciding things that are already settled project-wide. Pull in only what's relevant to *this* screen, not everything ever decided.

- Brand tone: plain-spoken, warm, "knowledgeable friend" — not a spec sheet, not gamer-aesthetic
- Priority order: [e.g. reason → tier → specs → software, or for admin: what-needs-attention → detail]
- Technical medium: [Dawn CSS custom properties / Polaris components] — no bundler, minimal JS

## Real content to use

**Why this exists:** placeholder/lorem-ipsum text hides real layout problems. Real content — including the awkward, too-long, or too-short cases — is what actually reveals whether a design holds up.

_(not placeholder text — use actual copy/data, including a "worst case": longest text, most items, edge case. If a persona matrix is above, this is where you pull its contrasting extremes.)_

[Paste real example content here]

## States to cover

**Why this exists:** a design that only shows the happy path isn't finished — these are the states most likely to get skipped and most likely to be visible to a panel during a live demo.

- [ ] Default / happy path
- [ ] Empty state
- [ ] Loading state
- [ ] Error / validation state
- [ ] **Destructive actions** — anything that deletes or irreversibly changes data needs a confirmation step before it fires. (This one was missing from the original version of this template — caught while designing the rule form's delete button.)

## Explicit non-goals

**Why this exists:** negative constraints stop generic drift far more effectively than positive ones. "Make it nice" invites anything; "don't add a hero carousel, don't add fields beyond the schema" bounds the decision space to something actually decidable.

[What to deliberately leave out — e.g. "no extra visual flourish," "don't add fields beyond the schema," "no dark theme"]

## Success criteria

**Why this exists:** the test for whether the screen actually solved the user story — not whether it looks nice, whether it *works* for the stated goal.

[How you'd know it worked — e.g. "a non-technical buyer feels reassured, not overwhelmed" / "a merchant can spot a coverage gap in under 5 seconds"]

## Open questions / decisions needed

**Why this exists:** this is the section most likely to go to waste if it stays vague. "What do you think about the layout?" is hard to actually answer — it invites a wall of text instead of a decision.

**How to fill it well:** frame each open question as a **concrete fork with named options**, not an open-ended prompt. For each fork:
- Name 2-3 real options (not infinite possibilities)
- State the trade-off of each — what you gain and what you give up, not just the upside
- Give a recommendation if you have one, and say why

This is exactly what worked when we designed the rule form: instead of "how should the slug field work," the real question was framed as *"dropdown restricted to the 6 registry personas (guarantees every rule matches something the quiz shows, but can't add a 7th persona without more work) vs. free text with format validation (more flexible, but a typo silently creates an orphaned, unreachable rule)."* That's answerable in one line. A vague version of the same question isn't.

[The actual fork you're unsure about, framed as above — options + trade-offs + a recommendation if you have one]
