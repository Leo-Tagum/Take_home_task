// @ts-check
import { and, desc, eq, sql } from "drizzle-orm";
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
 * @param {{ action?: string, entityType?: string, limit?: number, offset?: number }} [options]
 * @returns {Promise<{ rows: (typeof activityLog.$inferSelect)[], total: number }>}
 */
export async function listActivity(shopId, { action, entityType, limit = 50, offset = 0 } = {}) {
  const conditions = [eq(activityLog.shopId, shopId)];
  if (action) conditions.push(eq(activityLog.action, action));
  if (entityType) conditions.push(eq(activityLog.entityType, entityType));

  // Total alongside the page (not just `rows.length === limit`) is what lets
  // the activity page's Pagination component render "1–50 of 214" and know
  // whether `hasNext` — cheap enough at this table's scale to run every call
  // rather than caching (task9.md 9.3: "pagination (50/page)").
  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(activityLog)
      .where(and(...conditions))
      .orderBy(desc(activityLog.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: sql`count(*)`.mapWith(Number) })
      .from(activityLog)
      .where(and(...conditions)),
  ]);

  return { rows, total };
}
