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

export async function listRules(shopId, { includeInactive = false } = {}) {
  const conditions = includeInactive
    ? eq(rules.shopId, shopId)
    : and(eq(rules.shopId, shopId), eq(rules.isActive, true));

  return db.select().from(rules).where(conditions).orderBy(rules.useCaseLabel);
}

export async function getRule(shopId, id) {
  const [row] = await db
    .select()
    .from(rules)
    .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
  return row;
}

export async function createRule(shopId, data, actor = null) {
  return db.transaction(async (tx) => {
    const [result] = await tx.insert(rules).values({ ...data, shopId });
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

export async function updateRule(shopId, id, data, actor = null) {
  return db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(rules)
      .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
    if (!before) return undefined;

    await tx
      .update(rules)
      .set(data)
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
