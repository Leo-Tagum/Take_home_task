// @ts-check
// One-time (idempotent) setup: creates the 8 tier x device-type placeholder
// products and matching automated (smart) collections the theme's quiz CTA
// links point at (`${specTier}-laptop` / `${specTier}-desktop` — see
// metafieldSyncService.js and assets/quiz.js). Run once after installing
// the app on a dev store, before demoing the quiz's "Shop as Laptop/Desktop"
// buttons. Safe to re-run — skips anything that already exists by tag/handle.
import { eq } from "drizzle-orm";
import { db } from "./client.js";
import { shops } from "./schema.js";

const TIERS = [
  { tier: "starter", label: "Starter" },
  { tier: "balanced", label: "Balanced" },
  { tier: "performance", label: "Performance" },
  { tier: "pro", label: "Pro" },
];
const DEVICES = [
  { type: "laptop", label: "Laptop", priceMultiplier: 1.15 },
  { type: "desktop", label: "Desktop", priceMultiplier: 1.0 },
];
const BASE_PRICE = { starter: 550, balanced: 850, performance: 1300, pro: 1900 };

/**
 * @param {string} shop
 * @param {string} accessToken
 * @param {string} method
 * @param {string} path
 * @param {object} [body]
 */
async function rest(shop, accessToken, method, path, body) {
  const response = await fetch(`https://${shop}/admin/api/2024-10/${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": accessToken },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json();
  if (!response.ok) throw new Error(`${method} ${path} failed: ${JSON.stringify(json)}`);
  return json;
}

async function seedStorefrontCatalog() {
  const allShops = await db.select().from(shops);
  if (allShops.length === 0) {
    console.log("No shops found — install the app on a dev store first, then re-run this.");
    return;
  }

  for (const shopRow of allShops) {
    if (!shopRow.accessToken) {
      console.log(`\n=== ${shopRow.shop} === skipping — no access token (incomplete install?)`);
      continue;
    }
    const accessToken = shopRow.accessToken;
    console.log(`\n=== ${shopRow.shop} ===`);

    const { products: existingProducts } = await rest(shopRow.shop, accessToken, "GET", "products.json?limit=250");
    const existingTagSets = new Set(
      existingProducts.map((/** @type {any} */ p) => p.tags).filter((/** @type {string} */ t) => t.includes("tier-"))
    );

    for (const { tier, label: tierLabel } of TIERS) {
      for (const { type, label: deviceLabel, priceMultiplier } of DEVICES) {
        const tagString = `tier-${tier}, type-${type}`;
        if ([...existingTagSets].some((t) => t.includes(`tier-${tier}`) && t.includes(`type-${type}`))) {
          console.log(`- skip (exists): tier-${tier}/type-${type}`);
          continue;
        }
        const price = Math.round(BASE_PRICE[/** @type {keyof typeof BASE_PRICE} */ (tier)] * priceMultiplier);
        const title = `Purposebuilt ${tierLabel} ${deviceLabel}`;
        const { product } = await rest(shopRow.shop, accessToken, "POST", "products.json", {
          product: {
            title,
            product_type: deviceLabel,
            vendor: "Purposebuilt",
            status: "active",
            tags: tagString,
            body_html: `<p>The ${tierLabel.toLowerCase()} tier, built as a ${deviceLabel.toLowerCase()}.</p>`,
            variants: [{ price: String(price), inventory_management: null }],
          },
        });
        console.log(`✅ product: ${title} — $${price} — id ${product.id}`);
      }
    }

    const { smart_collections: existingCollections } = await rest(
      shopRow.shop,
      accessToken,
      "GET",
      "smart_collections.json?limit=250"
    );
    const existingHandles = new Set(existingCollections.map((/** @type {any} */ c) => c.handle));

    for (const { tier } of TIERS) {
      for (const { type } of DEVICES) {
        const handle = `${tier}-${type}`;
        if (existingHandles.has(handle)) {
          console.log(`- skip (exists): collection ${handle}`);
          continue;
        }
        const title = `${tier[0].toUpperCase()}${tier.slice(1)} ${type[0].toUpperCase()}${type.slice(1)}s`;
        const { smart_collection } = await rest(shopRow.shop, accessToken, "POST", "smart_collections.json", {
          smart_collection: {
            title,
            handle,
            disjunctive: false,
            rules: [
              { column: "tag", relation: "equals", condition: `tier-${tier}` },
              { column: "tag", relation: "equals", condition: `type-${type}` },
            ],
            published: true,
          },
        });
        console.log(`✅ collection: ${title} (/collections/${handle}) — id ${smart_collection.id}`);
      }
    }
  }
}

seedStorefrontCatalog()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Storefront catalog seed failed:", err);
    process.exit(1);
  });
