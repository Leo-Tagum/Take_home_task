// @ts-check
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { shops } from "../db/schema.js";

/**
 * Create or refresh the `shops` row for a shop on successful OAuth.
 * Called from the auth callback chain in index.js with the freshly-stored
 * offline session.
 *
 * @param {string} shopDomain
 * @param {string} accessToken
 */
export async function upsertShop(shopDomain, accessToken) {
  await db
    .insert(shops)
    .values({ shopDomain, accessToken })
    .onDuplicateKeyUpdate({ set: { accessToken } });
}

/**
 * Resolve the `shops.id` primary key for a shop domain. Every API route
 * needs this to scope queries — a shop should always exist by the time
 * `/api/*` is hit (OAuth runs first), but we upsert defensively in case a
 * session outlives a `shops` row (e.g. manual DB reset during dev).
 *
 * @param {string} shopDomain
 * @param {string} [accessToken] used only if the row needs to be created
 * @returns {Promise<number>}
 */
export async function getShopId(shopDomain, accessToken = "") {
  const [row] = await db
    .select({ id: shops.id })
    .from(shops)
    .where(eq(shops.shopDomain, shopDomain))
    .limit(1);
  if (row) return row.id;

  await upsertShop(shopDomain, accessToken);
  const [created] = await db
    .select({ id: shops.id })
    .from(shops)
    .where(eq(shops.shopDomain, shopDomain))
    .limit(1);
  return created.id;
}
