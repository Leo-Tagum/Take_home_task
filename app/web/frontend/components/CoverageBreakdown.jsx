import { Tooltip } from "@shopify/polaris";

/** Mirrors web/logic/coverage.js's weights — the point is to make that 40/40/20 math visible, not just the final score. */
const CHECKS = [
  { key: "breadth", label: "Breadth", weight: 40, hint: "Enough products assigned to the persona." },
  { key: "budgetFit", label: "Budget fit", weight: 40, hint: "Products span the persona's low/mid/high budget." },
  { key: "freshness", label: "Freshness", weight: 20, hint: "Assigned products are still in stock and published." },
];

/**
 * Three-segment bar, one per Coverage Score check, sized by its weight in
 * the overall score and filled to its own 0–100 value. Hover a segment for
 * what it measures.
 */
export function CoverageBreakdown({ breakdown }) {
  const label = CHECKS.map((c) => `${c.label} ${Math.round(breakdown[c.key])} of 100`).join(", ");

  return (
    <div className="cs-breakdown" role="img" aria-label={`Score breakdown — ${label}`}>
      {/* flexGrow lives on this wrapper, not inside the Tooltip — Tooltip
          renders its own span around the activator, which would otherwise
          swallow the sizing. */}
      {CHECKS.map((check) => {
        const value = Math.round(breakdown[check.key]);
        return (
          <div key={check.key} className="cs-breakdown__segment" style={{ flexGrow: check.weight }}>
            <Tooltip content={`${check.label} (${check.weight}% of score): ${value}/100 — ${check.hint}`}>
              <div className="cs-breakdown__track">
                <div className="cs-breakdown__fill" style={{ width: `${value}%` }} />
              </div>
            </Tooltip>
          </div>
        );
      })}
    </div>
  );
}
