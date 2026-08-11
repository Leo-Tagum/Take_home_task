// @ts-check
/**
 * Score → tone mapping (task8.md 8.2: "0–49 critical / 50–79 warning / 80+
 * success"). Mirrors the thresholds implied by web/logic/coverage.js's
 * output on the frontend, in plain-English badge copy.
 */

/** @param {number} score */
export function scoreTone(score) {
  if (score >= 80) return "success";
  if (score >= 50) return "warning";
  return "critical";
}

const TONE_COPY = {
  success: "On track",
  warning: "Could improve",
  critical: "Needs attention",
};

/** @param {number} score */
export function scoreLabel(score) {
  return TONE_COPY[scoreTone(score)];
}

/** Polaris Badge `status` value for a tone. */
export function toneToBadgeStatus(tone) {
  return tone; // Badge's status values ('success' | 'warning' | 'critical') line up 1:1.
}

/**
 * Polaris `ProgressBar` only ships 4 colors (no dedicated "warning" amber),
 * so the warning tier borrows `highlight` (teal) to stay visually distinct
 * from the critical/success reds and greens.
 */
export function toneToProgressColor(tone) {
  return tone === "warning" ? "highlight" : tone;
}
