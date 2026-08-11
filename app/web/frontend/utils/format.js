// @ts-check
/** Formatting helpers shared by the dashboard, activity feed, and (Task 9) the editor/translator. */

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const absoluteTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** @param {number | string} amount dollars, per lib/product-cache.js (Admin GraphQL amount, not cents) */
export function formatMoney(amount) {
  return currencyFormatter.format(Number(amount) || 0);
}

export function formatBudgetRange(min, max) {
  return `${formatMoney(min)}–${formatMoney(max)}`;
}

/** @param {string | number | Date} date */
export function formatAbsoluteTime(date) {
  return absoluteTimeFormatter.format(new Date(date));
}

const RELATIVE_UNITS = [
  { limit: 60, divisor: 1, unit: "just now" },
  { limit: 3600, divisor: 60, unit: "m ago" },
  { limit: 86400, divisor: 3600, unit: "h ago" },
  { limit: 604800, divisor: 86400, unit: "d ago" },
];

/**
 * "3h ago"-style relative time; falls back to an absolute date beyond a
 * week so the activity feed doesn't accumulate an unreadable "42d ago".
 * @param {string | number | Date} date
 */
export function formatRelativeTime(date) {
  const then = new Date(date).getTime();
  const diffSeconds = Math.max(0, Math.round((Date.now() - then) / 1000));

  if (diffSeconds < RELATIVE_UNITS[0].limit) return RELATIVE_UNITS[0].unit;

  for (const { limit, divisor, unit } of RELATIVE_UNITS.slice(1)) {
    if (diffSeconds < limit) return `${Math.floor(diffSeconds / divisor)}${unit}`;
  }

  return absoluteTimeFormatter.format(new Date(date));
}
