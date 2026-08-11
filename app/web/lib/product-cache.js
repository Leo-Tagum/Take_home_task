// @ts-check
import { shopifyGraphql } from "./shopify-graphql.js";

const CACHE_TTL_MS = 60_000;
/** @type {Map<number, { at: number, data: Map<string, ProductSnapshot> }>} */
const cacheByShop = new Map();

const PRODUCTS_QUERY = `
  query CoverageProducts($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Product {
        id
        status
        totalInventory
        priceRangeV2 { minVariantPrice { amount } }
      }
    }
  }
`;

/**
 * @typedef {{ gid: string, price: number, status: string, available: boolean }} ProductSnapshot
 */

/**
 * Fetches price/status/stock for a set of product gids via Admin GraphQL
 * `nodes(ids:)`, cached per shop for 60s (design §3.4 — dashboard coverage
 * math shouldn't re-fetch Shopify on every render).
 *
 * @param {number} shopId
 * @param {import("@shopify/shopify-api").Session} session
 * @param {string[]} gids
 * @returns {Promise<Map<string, ProductSnapshot>>}
 */
export async function getProductSnapshots(shopId, session, gids) {
  const uniqueGids = [...new Set(gids)];
  if (uniqueGids.length === 0) return new Map();

  const cached = cacheByShop.get(shopId);
  const isFresh = cached && Date.now() - cached.at < CACHE_TTL_MS;
  const missing = uniqueGids.filter((gid) => !isFresh || !cached.data.has(gid));

  if (missing.length === 0 && cached) {
    return cached.data;
  }

  const data = await shopifyGraphql(session, PRODUCTS_QUERY, { ids: uniqueGids });
  /** @type {Map<string, ProductSnapshot>} */
  const snapshots = new Map();
  for (const node of data?.nodes ?? []) {
    if (!node) continue;
    const price = Number(node.priceRangeV2?.minVariantPrice?.amount ?? 0);
    const status = node.status ?? "DRAFT";
    const available = status === "ACTIVE" && node.totalInventory !== 0;
    snapshots.set(node.id, { gid: node.id, price, status, available });
  }

  cacheByShop.set(shopId, { at: Date.now(), data: snapshots });
  return snapshots;
}
