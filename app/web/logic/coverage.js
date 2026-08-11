// @ts-check
/**
 * Coverage Score — the app's logic-based feature (design §3): "is my quiz
 * actually working?" Pure function, no DB/API — takes plain data in,
 * returns a score + plain-English alerts. Task 10 adds the vitest suite on
 * top of this module; it's built now because the dashboard route (7.4)
 * needs it to respond.
 *
 * Weights: breadth 40%, budget fit 40%, freshness 20%.
 */

const BREADTH_FULL_MARKS_AT = 5;

/**
 * @typedef {{ name: string, budgetMin: number, budgetMax: number }} PersonaInput
 * @typedef {{ price: number, available: boolean }} ProductInput
 * @typedef {{
 *   score: number,
 *   breakdown: { breadth: number, budgetFit: number, freshness: number },
 *   alerts: string[],
 * }} CoverageResult
 */

/**
 * @param {{ persona: PersonaInput, products: ProductInput[] }} input
 * @returns {CoverageResult}
 */
export function coverageScore({ persona, products }) {
  const alerts = [];
  const count = products.length;

  // Breadth (40%): 0 products → 0; linear to full marks at 5+ assigned.
  const breadth = clamp((Math.min(count, BREADTH_FULL_MARKS_AT) / BREADTH_FULL_MARKS_AT) * 100);
  if (count === 0) {
    alerts.push(`${persona.name} has no products assigned — the quiz results page would be empty.`);
  }

  // Budget fit (40%): does coverage span the persona's low/mid/high budget thirds?
  const { budgetFit, alerts: budgetAlerts } = scoreBudgetFit(persona, products);
  alerts.push(...budgetAlerts);

  // Freshness (20%): fraction of assigned products still ACTIVE and in stock.
  const availableCount = products.filter((p) => p.available).length;
  const freshness = count === 0 ? 0 : clamp((availableCount / count) * 100);
  const unavailableCount = count - availableCount;
  if (count > 0 && unavailableCount > 0) {
    alerts.push(
      `${persona.name} has ${unavailableCount} unavailable product${unavailableCount === 1 ? "" : "s"} assigned — shoppers may hit dead ends.`
    );
  }

  const score = Math.round(breadth * 0.4 + budgetFit * 0.4 + freshness * 0.2);

  return {
    score: clamp(score),
    breakdown: { breadth, budgetFit, freshness },
    alerts,
  };
}

function scoreBudgetFit(persona, products) {
  const { name, budgetMin, budgetMax } = persona;

  // Empty/invalid range edge case → treat as full (nothing to fail against).
  if (!(budgetMax > budgetMin)) {
    return { budgetFit: 100, alerts: [] };
  }
  if (products.length === 0) {
    return { budgetFit: 0, alerts: [] };
  }

  const third = (budgetMax - budgetMin) / 3;
  const lowMax = budgetMin + third;
  const midMax = budgetMin + 2 * third;

  const buckets = {
    low: products.some((p) => p.price < lowMax),
    mid: products.some((p) => p.price >= lowMax && p.price < midMax),
    high: products.some((p) => p.price >= midMax),
  };

  const filled = Object.values(buckets).filter(Boolean).length;
  const budgetFit = clamp((filled / 3) * 100);

  const alerts = [];
  if (!buckets.low) {
    alerts.push(`${name} has no products under $${Math.round(lowMax)} — shoppers on a budget see empty results.`);
  }
  if (!buckets.mid) {
    alerts.push(
      `${name} has no products between $${Math.round(lowMax)} and $${Math.round(midMax)} — shoppers with a mid-range budget see empty results.`
    );
  }
  if (!buckets.high) {
    alerts.push(`${name} has no products over $${Math.round(midMax)} — shoppers who want to spend more see empty results.`);
  }

  return { budgetFit, alerts };
}

function clamp(value, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value));
}
