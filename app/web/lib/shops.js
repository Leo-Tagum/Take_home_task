// @ts-check
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { sessions, shops } from "../db/schema.js";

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

/**
 * Erase everything this app stored about a shop — the `SHOP_REDACT`
 * mandatory compliance webhook (privacy.js), fired ~48h after uninstall.
 * Two deletes, not one: `personas`, `spec_translations`, and `activity_log`
 * all reference `shops.id` with `onDelete: "cascade"` (schema.js) — and
 * `personas`' own cascade takes `persona_products` with it — so dropping the
 * `shops` row handles those for free. `sessions` isn't FK-linked to `shops`
 * (it's keyed by Shopify's own session id, not `shops.id`) and holds its own
 * OAuth access token, so it needs an explicit delete by shop domain.
 * A no-op (no error) if the shop was already deleted or never existed.
 *
 * @param {string} shopDomain
 */
export async function deleteShop(shopDomain) {
  await db.delete(sessions).where(eq(sessions.shop, shopDomain));
  await db.delete(shops).where(eq(shops.shopDomain, shopDomain));
}
