// @ts-check
import { describe, expect, it } from "vitest";
import { coverageScore } from "./coverage.js";

/**
 * Coverage Score — the app's logic-based feature (design §3 and
 * task10.md 10.1). Pure input/output, no DB/API, so every case below is
 * plain data in, `{ score, breakdown, alerts }` out.
 */

const persona = (overrides = {}) => ({
  name: "Gamer",
  budgetMin: 1000,
  budgetMax: 4000,
  ...overrides,
});

const product = (price, available = true) => ({ price, available });

describe("coverageScore", () => {
  it("empty persona → 0 and an alert that the quiz would dead-end", () => {
    const { score, breakdown, alerts } = coverageScore({
      persona: persona({ name: "Video Editor" }),
      products: [],
    });

    expect(score).toBe(0);
    expect(breakdown).toEqual({ breadth: 0, budgetFit: 0, freshness: 0 });
    expect(alerts.some((a) => a.includes("Video Editor") && a.includes("no products assigned"))).toBe(true);
  });

  it("full healthy persona (5+ products, all budget bands, all available) scores 80+", () => {
    const { score, alerts } = coverageScore({
      persona: persona({ budgetMin: 500, budgetMax: 3500 }), // thirds: <1500, 1500-2500, >2500
      products: [product(600), product(900), product(1800), product(2200), product(2800), product(3300)],
    });

    expect(score).toBeGreaterThanOrEqual(80);
    expect(alerts).toHaveLength(0);
  });

  it('the "$3,000-rigs-only gamer" case: budget alert names the empty low bucket', () => {
    const { breakdown, alerts } = coverageScore({
      persona: persona({ name: "Gamer", budgetMin: 1000, budgetMax: 4000 }), // thirds: <2000, 2000-3000, >3000
      products: [product(3200), product(3400), product(3800)],
    });

    expect(breakdown.budgetFit).toBeLessThan(100);
    expect(alerts.some((a) => a.includes("Gamer") && a.includes("no products under $2000"))).toBe(true);
    // Mid bucket is also empty here — the alert names that bucket too, but
    // never the high bucket, which is well covered.
    expect(alerts.some((a) => a.includes("no products between $2000 and $3000"))).toBe(true);
    expect(alerts.some((a) => a.includes("over $3000"))).toBe(false);
  });

  it("an empty/invalid budget range is treated as fully covered (no bucket to fail)", () => {
    const { breakdown, alerts } = coverageScore({
      persona: persona({ budgetMin: 1500, budgetMax: 1500 }),
      products: [product(1500)],
    });

    expect(breakdown.budgetFit).toBe(100);
    expect(alerts.some((a) => a.includes("no products"))).toBe(false);
  });

  it("archived/unavailable products decay freshness and raise an alert", () => {
    const { breakdown, alerts } = coverageScore({
      persona: persona(),
      products: [product(1200, true), product(1500, true), product(3500, false)],
    });

    expect(breakdown.freshness).toBeCloseTo((2 / 3) * 100, 5);
    expect(alerts.some((a) => a.includes("1 unavailable product"))).toBe(true);
  });

  it("all products available → full freshness marks, no unavailability alert", () => {
    const { breakdown, alerts } = coverageScore({
      persona: persona(),
      products: [product(1200), product(2500), product(3800)],
    });

    expect(breakdown.freshness).toBe(100);
    expect(alerts.some((a) => a.includes("unavailable"))).toBe(false);
  });

  it("breadth scales linearly up to the 5-product full-marks threshold", () => {
    const scoreFor = (count) =>
      coverageScore({
        persona: persona(),
        products: Array.from({ length: count }, () => product(2500)),
      }).breakdown.breadth;

    expect(scoreFor(1)).toBeCloseTo(20, 5);
    expect(scoreFor(2)).toBeCloseTo(40, 5);
    expect(scoreFor(5)).toBe(100);
    expect(scoreFor(8)).toBe(100); // caps, doesn't reward hoarding past 5
  });

  it("weights sum correctly: overall score is 0.4*breadth + 0.4*budgetFit + 0.2*freshness", () => {
    // budgetMin/Max 1000/4000 → thirds at 2000/3000. 3 products, all 3
    // buckets filled, 1 of 3 unavailable — every term lands on a clean
    // number so the weighted sum can be hand-checked.
    const products = [product(1200, true), product(2500, true), product(3800, false)];
    const { score, breakdown } = coverageScore({ persona: persona(), products });

    expect(breakdown).toEqual({ breadth: 60, budgetFit: 100, freshness: (2 / 3) * 100 });
    expect(score).toBe(Math.round(60 * 0.4 + 100 * 0.4 + (2 / 3) * 100 * 0.2));
    expect(score).toBe(77);
  });
});
