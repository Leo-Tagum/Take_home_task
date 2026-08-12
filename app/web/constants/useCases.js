// @ts-check

/**
 * Canonical use-case registry — the single source of truth for which
 * personas the quiz offers and which ones the coverage-gap check measures
 * against. Shared so the two never drift apart. See APP_DECISIONS.md
 * ("Results UX") for why these six personas were chosen.
 */
export const USE_CASE_REGISTRY = [
  { slug: "visual-artist", label: "Visual Artist" },
  { slug: "architecture-student", label: "Architecture Student" },
  { slug: "engineering-student", label: "Engineering Student" },
  { slug: "teacher", label: "Teacher" },
  { slug: "computer-science-student", label: "Computer Science Student" },
  { slug: "hobbyist", label: "Hobbyist" },
];

/**
 * Canonical spec-tier registry, in ascending order. Must stay in sync with
 * the `rules.specTier` mysqlEnum in db/schema.js (hand-maintained in both
 * places, same as USE_CASE_REGISTRY — there's no single derivation point
 * across the Drizzle schema and this constants module).
 *
 * The quiz matches on (persona, budget tier) as of the "persona + budget
 * tier matching" decision (APP_DECISIONS.md) — this is the tier axis, used
 * by coverageGapService.js to measure the full persona x tier grid instead
 * of just persona coverage.
 */
export const SPEC_TIER_REGISTRY = [
  { slug: "starter", label: "Starter" },
  { slug: "balanced", label: "Balanced" },
  { slug: "performance", label: "Performance" },
  { slug: "pro", label: "Pro" },
];
