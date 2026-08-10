/**
 * Computes a field-by-field diff between two rule snapshots for display.
 * Matches the "whole-row snapshots stored, diff computed client-side"
 * decision in APP_DECISIONS.md — activity_log stores full before/after
 * JSON, not per-field deltas, so this is where the deltas actually get
 * derived, only when someone wants to look at them.
 */
export function diffRuleSnapshots(previousValue, newValue) {
  const keys = new Set([...Object.keys(previousValue || {}), ...Object.keys(newValue || {})]);
  const SKIP_KEYS = new Set(["id", "shopId", "createdAt", "updatedAt"]);

  const rows = [];
  for (const key of keys) {
    if (SKIP_KEYS.has(key)) continue;
    const before = previousValue ? previousValue[key] : undefined;
    const after = newValue ? newValue[key] : undefined;
    const beforeStr = formatValue(before);
    const afterStr = formatValue(after);
    if (beforeStr !== afterStr) {
      rows.push({ field: key, before: beforeStr, after: afterStr });
    }
  }
  return rows;
}

function formatValue(value) {
  if (value === undefined || value === null) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
