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
