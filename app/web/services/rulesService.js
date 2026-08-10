// @ts-check
import { and, desc, eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { rules, activityLog } from "../db/schema.js";

/**
 * CRUD for the use-case -> spec-tier -> software rules, with every mutation
 * wrapped in a transaction alongside an activity_log row (audit trail).
 * See APP_DECISIONS.md for why: whole-row snapshots, one transaction per
 * write so the rule and its audit entry never go out of sync.
 */

/** @typedef {{ useCaseSlug?: string, useCaseLabel?: string, track?: string, specTier?: string, reasonPlain?: string, specSummary?: object, productTag?: string, softwareRecommendations?: readonly object[], isActive?: boolean }} RuleInput */

// Fields a client is allowed to set. shopId/id/createdAt/updatedAt are
// server-owned — never trust a client payload for those, even though the
// route handlers don't currently forward them either (defense in depth).
/** @type {(keyof RuleInput)[]} */
const WRITABLE_FIELDS = [
  "useCaseSlug",
  "useCaseLabel",
  "track",
  "specTier",
  "reasonPlain",
  "specSummary",
  "productTag",
  "softwareRecommendations",
  "isActive",
];

/**
 * Filters a client payload down to the writable field set. The return type
 * is intentionally loose (Object.fromEntries can't preserve per-key literal
 * types) — the real safety net is runtime, not compile-time: the route's
 * validateRulePayload requires the right fields to be present, and MySQL's
 * own enum columns (track, specTier) reject invalid values as a backstop.
 * @param {RuleInput} data
 * @returns {any}
 */
function pickWritableFields(data) {
  return Object.fromEntries(
    WRITABLE_FIELDS.filter((field) => data[field] !== undefined).map((field) => [field, data[field]])
  );
}

/**
 * @param {string} shopId
 * @param {{ includeInactive?: boolean }} [options]
 */
export async function listRules(shopId, { includeInactive = false } = {}) {
  const conditions = includeInactive
    ? eq(rules.shopId, shopId)
    : and(eq(rules.shopId, shopId), eq(rules.isActive, true));

  return db.select().from(rules).where(conditions).orderBy(rules.useCaseLabel);
}

/**
 * @param {string} shopId
 * @param {number} id
 */
export async function getRule(shopId, id) {
  const [row] = await db
    .select()
    .from(rules)
    .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
  return row;
}

/**
 * @param {string} shopId
 * @param {RuleInput} data
 * @param {string | null} [actor]
 */
export async function createRule(shopId, data, actor = null) {
  return db.transaction(async (tx) => {
    // pickWritableFields' return type can't statically prove it matches the
    // schema's strict insert shape (see its own comment) — the runtime
    // allowlist + validateRulePayload + MySQL's enum columns are the actual
    // guardrails here, so this cast is a deliberate, narrow escape hatch.
    const insertValues = /** @type {any} */ ({ ...pickWritableFields(data), shopId });
    const [result] = await tx.insert(rules).values(insertValues);
    const insertId = result.insertId;

    const [created] = await tx.select().from(rules).where(eq(rules.id, insertId));

    await tx.insert(activityLog).values({
      shopId,
      ruleId: created.id,
      ruleSnapshotLabel: created.useCaseLabel,
      action: "create",
      previousValue: null,
      newValue: created,
      actor,
    });

    return created;
  });
}

/**
 * @param {string} shopId
 * @param {number} id
 * @param {RuleInput} data
 * @param {string | null} [actor]
 */
export async function updateRule(shopId, id, data, actor = null) {
  return db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(rules)
      .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
    if (!before) return undefined;

    await tx
      .update(rules)
      .set(pickWritableFields(data))
      .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));

    const [after] = await tx.select().from(rules).where(eq(rules.id, id));

    await tx.insert(activityLog).values({
      shopId,
      ruleId: id,
      ruleSnapshotLabel: after.useCaseLabel,
      action: "update",
      previousValue: before,
      newValue: after,
      actor,
    });

    return after;
  });
}

/**
 * @param {string} shopId
 * @param {number} id
 * @param {string | null} [actor]
 */
export async function deleteRule(shopId, id, actor = null) {
  return db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(rules)
      .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
    if (!before) return false;

    // Insert the audit row while the rule still exists (FK requires it),
    // then delete — the FK's ON DELETE SET NULL nulls activity_log.rule_id
    // for this row too, which is fine: ruleSnapshotLabel keeps it readable.
    await tx.insert(activityLog).values({
      shopId,
      ruleId: id,
      ruleSnapshotLabel: before.useCaseLabel,
      action: "delete",
      previousValue: before,
      newValue: null,
      actor,
    });

    await tx.delete(rules).where(and(eq(rules.id, id), eq(rules.shopId, shopId)));

    return true;
  });
}

/**
 * @param {string} shopId
 * @param {{ ruleId?: number, action?: "create" | "update" | "delete", limit?: number, offset?: number }} [options]
 */
export async function listActivityLog(shopId, { ruleId, action, limit = 50, offset = 0 } = {}) {
  const conditions = [eq(activityLog.shopId, shopId)];
  if (ruleId) conditions.push(eq(activityLog.ruleId, ruleId));
  if (action) conditions.push(eq(activityLog.action, action));

  return db
    .select()
    .from(activityLog)
    .where(and(...conditions))
    .orderBy(desc(activityLog.changedAt))
    .limit(limit)
    .offset(offset);
}
