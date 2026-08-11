// @ts-check
import { and, desc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { activityLog } from "../db/schema.js";

/**
 * Records one row in `activity_log`. Called by every mutation route —
 * design §3: "every mutation writing to the activity log".
 *
 * @param {number} shopId
 * @param {string} actor shop domain (offline sessions have no user name)
 * @param {"created"|"updated"|"deleted"|"synced"|"seeded"} action
 * @param {string} entityType e.g. "persona", "persona_products", "spec_translation"
 * @param {string|null} entityId
 * @param {Record<string, unknown>} [details]
 */
export async function logActivity(shopId, actor, action, entityType, entityId, details = {}) {
  await db.insert(activityLog).values({
    shopId,
    actor,
    action,
    entityType,
    entityId,
    details,
  });
}

/**
 * @param {number} shopId
 * @param {{ type?: string, limit?: number }} [options]
 */
export async function listActivity(shopId, { type, limit = 50 } = {}) {
  const conditions = [eq(activityLog.shopId, shopId)];
  if (type) conditions.push(eq(activityLog.action, type));

  return db
    .select()
    .from(activityLog)
    .where(and(...conditions))
    .orderBy(desc(activityLog.createdAt))
    .limit(limit);
}
