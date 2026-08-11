// @ts-check
import "dotenv/config"; // loads app/web/.env (DATABASE_URL) — must be the first import, same reason as index.js

import { basename } from "node:path";
import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { LATEST_API_VERSION } from "@shopify/shopify-api";

import { db } from "../db/index.js";
import { shops } from "../db/schema.js";
import { DrizzleSessionStorage } from "../db/session-storage.js";
import { logActivity } from "../lib/activity.js";
import { COMPUTER_PARTS_CATALOG, CATEGORY_LABELS } from "./computer-parts-catalog.js";

/**
 * Deliberately NOT importing `../lib/shopify-graphql.js` here: that module
 * pulls in `../shopify.js`, which calls `shopifyApp()` at import time and
 * hard-requires SHOPIFY_API_KEY/SHOPIFY_API_SECRET/HOST (the OAuth app
 * config). Those only exist inside the process `shopify app dev` spawns —
 * they're never written to `.env`, so a standalone script run from a
 * separate terminal can't see them. This script only needs to make
 * authenticated Admin GraphQL calls with an *already-issued* offline access
 * token (read straight from the `sessions` table), which doesn't require
 * the app's client secret at all — so it talks to the Admin API directly
 * over HTTP instead, mirroring shopify-graphql.js's retry-once-on-5xx
 * behavior locally.
 */
const RETRIABLE_STATUS = new Set([429, 500, 502, 503, 504]);

async function shopifyGraphql(session, query, variables) {
  const url = `https://${session.shop}/admin/api/${LATEST_API_VERSION}/graphql.json`;
  const request = () =>
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": session.accessToken,
      },
      body: JSON.stringify({ query, variables }),
    });

  let response = await request();
  if (!response.ok && RETRIABLE_STATUS.has(response.status)) {
    response = await request();
  }
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Shopify Admin API request failed: ${response.status} ${body}`);
  }
  const json = await response.json();
  if (json.errors) {
    throw new Error(`Shopify GraphQL error: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

/**
 * One-time bulk import of the real computer-parts catalog
 * (`computer-parts-catalog.js`) into a Shopify dev store: creates each
 * product with a price, vendor, category/budget/persona tags, and its
 * local product photo(s); skips anything that already exists by title;
 * logs every creation to the app's activity_log like the rest of the app
 * does.
 *
 * NOT wired into personaProducts — see the plan file's "Why components
 * skip personaProducts" note: coverage.js's budget-fit math assumes
 * persona-scale ($500-3500) product prices, and a $12 fan would corrupt
 * that scoring. Tag-based persona filtering (already read generically by
 * theme/sections/collection-grid.liquid) is enough for these.
 *
 * ⚠️ The staged-upload / productCreateMedia / productVariantsBulkUpdate
 * mutation shapes below are written from the documented, stable Admin
 * GraphQL API pattern for API version 2025-07 (this repo has no cached
 * schema to introspect against). ALWAYS run with --dry-run first, and if
 * --commit throws a GraphQL userErrors/field-not-found error, check the
 * exact field names for your store's API version in the Shopify GraphiQL
 * app before re-running.
 *
 * Usage:
 *   node scripts/import-computer-parts.js --shop <shop>.myshopify.com [--dry-run]
 *   node scripts/import-computer-parts.js --shop <shop>.myshopify.com --commit
 *   node scripts/import-computer-parts.js --shop <shop>.myshopify.com --commit --only gpu
 *
 * Re-pricing already-created products (e.g. after switching the store's
 * currency, or after the catalog's prices change) — finds each by title and
 * patches its variant price, no re-create/re-upload:
 *   node scripts/import-computer-parts.js --shop <shop>.myshopify.com --update-prices --dry-run
 *   node scripts/import-computer-parts.js --shop <shop>.myshopify.com --update-prices --commit
 *
 * Publishing already-created products to the Online Store channel — needed
 * as a one-time backfill because `productCreate` doesn't publish anywhere
 * automatically (new creates publish themselves now, see createProduct()):
 *   node scripts/import-computer-parts.js --shop <shop>.myshopify.com --publish --commit
 *
 * Requires the `read_publications`/`write_publications` scopes in
 * shopify.app.toml — re-authenticate the app after a scope change before
 * running this (the offline access token won't have the new scope until
 * you do).
 *
 * Run from app/web/ (e.g. `npm run seed:parts -- --shop ...`) so dotenv
 * picks up app/web/.env.
 */

const ACTOR = "import-script";

const PRODUCT_SEARCH_QUERY = `
  query FindProductByTitle($query: String!) {
    products(first: 5, query: $query) {
      nodes {
        id
        title
        variants(first: 1) {
          nodes { id price }
        }
      }
    }
  }
`;

const CREATE_PRODUCT_MUTATION = `
  mutation CreateComputerPart($input: ProductInput!) {
    productCreate(input: $input) {
      product {
        id
        variants(first: 1) {
          nodes { id }
        }
      }
      userErrors { field message }
    }
  }
`;

const SET_VARIANT_PRICE_MUTATION = `
  mutation SetVariantPrice($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkUpdate(productId: $productId, variants: $variants) {
      productVariants { id price }
      userErrors { field message }
    }
  }
`;

const STAGED_UPLOADS_CREATE_MUTATION = `
  mutation StagedUploadsCreate($input: [StagedUploadInput!]!) {
    stagedUploadsCreate(input: $input) {
      stagedTargets {
        url
        resourceUrl
        parameters { name value }
      }
      userErrors { field message }
    }
  }
`;

const CREATE_MEDIA_MUTATION = `
  mutation CreateProductMedia($productId: ID!, $media: [CreateMediaInput!]!) {
    productCreateMedia(productId: $productId, media: $media) {
      media { id status }
      mediaUserErrors { field message }
    }
  }
`;

const PUBLICATIONS_QUERY = `
  query OnlineStorePublication {
    publications(first: 10) {
      nodes { id name }
    }
  }
`;

const PUBLISH_MUTATION = `
  mutation PublishToChannel($id: ID!, $input: [PublicationInput!]!) {
    publishablePublish(id: $id, input: $input) {
      userErrors { field message }
    }
  }
`;

function parseArgs(argv) {
  const args = { shop: null, dryRun: true, only: null, updatePrices: false, publish: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--shop") args.shop = argv[++i];
    else if (arg === "--commit") args.dryRun = false;
    else if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--only") args.only = argv[++i];
    else if (arg === "--update-prices") args.updatePrices = true;
    else if (arg === "--publish") args.publish = true;
    else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(1);
    }
  }
  if (!args.shop) {
    console.error(
      "Usage: node scripts/import-computer-parts.js --shop <shop>.myshopify.com [--commit] [--only <category>] [--update-prices | --publish]"
    );
    process.exit(1);
  }
  if (args.updatePrices && args.publish) {
    console.error("Pass only one of --update-prices or --publish at a time.");
    process.exit(1);
  }
  return args;
}

function mimeTypeFor(path) {
  const ext = path.toLowerCase().split(".").pop();
  if (ext === "png") return "image/png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  return "image/webp";
}

function escapeForQuery(value) {
  return value.replace(/['\\]/g, "\\$&");
}

function tagsFor(entry) {
  return [
    `category:${entry.category}`,
    `budget:${entry.budgetTag}`,
    ...entry.personaTags.map((slug) => `persona:${slug}`),
  ];
}

let onlineStorePublicationId; // cached for the life of the process

async function getOnlineStorePublicationId(session) {
  if (onlineStorePublicationId) return onlineStorePublicationId;
  const data = await shopifyGraphql(session, PUBLICATIONS_QUERY);
  const online = data?.publications?.nodes?.find((pub) => pub.name === "Online Store");
  if (!online) {
    throw new Error(
      `Could not find an "Online Store" publication (got: ${JSON.stringify(data?.publications?.nodes)})`
    );
  }
  onlineStorePublicationId = online.id;
  return onlineStorePublicationId;
}

async function publishToOnlineStore(session, productId) {
  const publicationId = await getOnlineStorePublicationId(session);
  const data = await shopifyGraphql(session, PUBLISH_MUTATION, {
    id: productId,
    input: [{ publicationId }],
  });
  const errors = data?.publishablePublish?.userErrors ?? [];
  if (errors.length > 0) {
    throw new Error(`publishablePublish failed for ${productId}: ${JSON.stringify(errors)}`);
  }
}

async function findExistingProduct(session, title) {
  const data = await shopifyGraphql(session, PRODUCT_SEARCH_QUERY, {
    query: `title:'${escapeForQuery(title)}'`,
  });
  return data?.products?.nodes?.find(
    (node) => node.title.trim().toLowerCase() === title.trim().toLowerCase()
  );
}

async function uploadImage(session, filePath) {
  const filename = basename(filePath);
  const mimeType = mimeTypeFor(filePath);
  const bytes = await readFile(filePath);

  const staged = await shopifyGraphql(session, STAGED_UPLOADS_CREATE_MUTATION, {
    input: [
      {
        filename,
        mimeType,
        httpMethod: "POST",
        resource: "IMAGE",
        fileSize: String(bytes.length),
      },
    ],
  });

  const stagedErrors = staged?.stagedUploadsCreate?.userErrors ?? [];
  if (stagedErrors.length > 0) {
    throw new Error(`stagedUploadsCreate failed for ${filename}: ${JSON.stringify(stagedErrors)}`);
  }
  const target = staged.stagedUploadsCreate.stagedTargets[0];

  const form = new FormData();
  for (const { name, value } of target.parameters) {
    form.append(name, value);
  }
  form.append("file", new Blob([bytes], { type: mimeType }), filename);

  const uploadResponse = await fetch(target.url, { method: "POST", body: form });
  if (!uploadResponse.ok) {
    const body = await uploadResponse.text();
    throw new Error(`Image upload failed for ${filename}: ${uploadResponse.status} ${body}`);
  }

  return target.resourceUrl;
}

async function createProduct(session, entry) {
  const createData = await shopifyGraphql(session, CREATE_PRODUCT_MUTATION, {
    input: {
      title: entry.title,
      vendor: entry.vendor,
      productType: CATEGORY_LABELS[entry.category],
      tags: tagsFor(entry),
    },
  });

  const createErrors = createData?.productCreate?.userErrors ?? [];
  if (createErrors.length > 0) {
    throw new Error(`productCreate failed for ${entry.title}: ${JSON.stringify(createErrors)}`);
  }

  const product = createData.productCreate.product;
  const variantId = product.variants.nodes[0]?.id;

  if (variantId) {
    const priceData = await shopifyGraphql(session, SET_VARIANT_PRICE_MUTATION, {
      productId: product.id,
      variants: [{ id: variantId, price: entry.price.toFixed(2) }],
    });
    const priceErrors = priceData?.productVariantsBulkUpdate?.userErrors ?? [];
    if (priceErrors.length > 0) {
      throw new Error(
        `productVariantsBulkUpdate failed for ${entry.title}: ${JSON.stringify(priceErrors)}`
      );
    }
  } else {
    console.warn(`  ⚠ ${entry.title}: no default variant returned — price not set`);
  }

  for (const imagePath of entry.imagePaths) {
    try {
      const resourceUrl = await uploadImage(session, imagePath);
      const mediaData = await shopifyGraphql(session, CREATE_MEDIA_MUTATION, {
        productId: product.id,
        media: [{ originalSource: resourceUrl, mediaContentType: "IMAGE", alt: entry.title }],
      });
      const mediaErrors = mediaData?.productCreateMedia?.mediaUserErrors ?? [];
      if (mediaErrors.length > 0) {
        console.warn(
          `  ⚠ productCreateMedia warning for ${entry.title} (${basename(imagePath)}): ${JSON.stringify(mediaErrors)}`
        );
      }
    } catch (error) {
      console.warn(`  ⚠ image upload failed for ${entry.title} (${basename(imagePath)}): ${error.message}`);
    }
  }

  // productCreate doesn't publish anywhere by default — without this the
  // product exists in the admin but is invisible/unpurchasable on the
  // storefront (availableForSale can be true while onlineStoreUrl stays
  // null). Only products made by hand in the dashboard auto-publish.
  try {
    await publishToOnlineStore(session, product.id);
  } catch (error) {
    console.warn(`  ⚠ publish to Online Store failed for ${entry.title}: ${error.message}`);
  }

  return product.id;
}

async function updatePrice(session, product, entry) {
  const variantId = product.variants.nodes[0]?.id;
  if (!variantId) {
    throw new Error(`${entry.title}: product has no variant to price`);
  }
  const priceData = await shopifyGraphql(session, SET_VARIANT_PRICE_MUTATION, {
    productId: product.id,
    variants: [{ id: variantId, price: entry.price.toFixed(2) }],
  });
  const priceErrors = priceData?.productVariantsBulkUpdate?.userErrors ?? [];
  if (priceErrors.length > 0) {
    throw new Error(
      `productVariantsBulkUpdate failed for ${entry.title}: ${JSON.stringify(priceErrors)}`
    );
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const catalog = args.only
    ? COMPUTER_PARTS_CATALOG.filter((entry) => entry.category === args.only)
    : COMPUTER_PARTS_CATALOG;

  if (catalog.length === 0) {
    console.error(
      `No catalog entries match category "${args.only}". Valid categories: ${Object.keys(CATEGORY_LABELS).join(", ")}`
    );
    process.exit(1);
  }

  const verb = args.updatePrices ? "Re-pricing" : args.publish ? "Publishing" : "Importing";
  console.log(
    `${args.dryRun ? "[DRY RUN] " : ""}${verb} ${catalog.length} product(s) in ${args.shop}\n`
  );

  // Dry run only reads the local catalog data — no DB/Shopify connectivity
  // required, so it works even before the app is installed anywhere.
  let shopRow = null;
  let session = null;
  if (!args.dryRun) {
    [shopRow] = await db.select().from(shops).where(eq(shops.shopDomain, args.shop)).limit(1);
    if (!shopRow) {
      console.error(
        `No shop row found for "${args.shop}" in the shops table — install the app on this store first.`
      );
      process.exit(1);
    }

    session = await new DrizzleSessionStorage(db).loadSession(`offline_${args.shop}`);
    if (!session) {
      console.error(
        `No offline session found for "${args.shop}" — install/authenticate the app on this store first.`
      );
      process.exit(1);
    }
  }

  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (const entry of catalog) {
    const priceLabel = `₱${entry.price.toLocaleString("en-PH")}`;
    const label = `${entry.title} — ${priceLabel} (${entry.tier}, ${CATEGORY_LABELS[entry.category]})`;

    if (args.dryRun) {
      const verbLabel = args.updatePrices ? "re-price" : args.publish ? "publish" : "create";
      console.log(`  would ${verbLabel}: ${label}`);
      if (!args.updatePrices && !args.publish) {
        console.log(`    tags: ${tagsFor(entry).join(", ")}`);
        console.log(`    images: ${entry.imagePaths.map((p) => basename(p)).join(", ")}`);
      }
      continue;
    }

    try {
      const existing = await findExistingProduct(session, entry.title);

      if (args.updatePrices) {
        if (!existing) {
          console.log(`  skipped (not found — run without --update-prices first): ${entry.title}`);
          skipped++;
          continue;
        }
        const oldPrice = existing.variants.nodes[0]?.price;
        await updatePrice(session, existing, entry);
        await logActivity(shopRow.id, ACTOR, "updated", "product", existing.id, {
          title: entry.title,
          oldPrice,
          newPrice: entry.price,
        });
        console.log(`  re-priced: ${entry.title} — ${oldPrice} → ${priceLabel}`);
        updated++;
        continue;
      }

      if (args.publish) {
        if (!existing) {
          console.log(`  skipped (not found — run without --publish first): ${entry.title}`);
          skipped++;
          continue;
        }
        await publishToOnlineStore(session, existing.id);
        await logActivity(shopRow.id, ACTOR, "updated", "product", existing.id, {
          title: entry.title,
          publishedTo: "Online Store",
        });
        console.log(`  published: ${entry.title} — ${existing.id}`);
        updated++;
        continue;
      }

      if (existing) {
        console.log(`  skipped (already exists): ${entry.title} — ${existing.id}`);
        skipped++;
        continue;
      }

      const productId = await createProduct(session, entry);
      await logActivity(shopRow.id, ACTOR, "seeded", "product", productId, {
        title: entry.title,
        category: entry.category,
        tier: entry.tier,
        vendor: entry.vendor,
        price: entry.price,
      });
      console.log(`  created: ${label} — ${productId}`);
      created++;
    } catch (error) {
      console.error(`  FAILED: ${entry.title} — ${error.message}`);
      failed++;
    }
  }

  const summary = args.dryRun
    ? `${catalog.length} planned`
    : args.updatePrices
      ? `${updated} re-priced, ${skipped} skipped, ${failed} failed`
      : args.publish
        ? `${updated} published, ${skipped} skipped, ${failed} failed`
        : `${created} created, ${skipped} skipped, ${failed} failed`;
  console.log(`\n${args.dryRun ? "[DRY RUN] " : ""}Done. ${summary}.`);

  if (!args.dryRun && failed > 0) process.exitCode = 1;
  process.exit(process.exitCode ?? 0);
}

main().catch((error) => {
  console.error("Import script crashed:", error);
  process.exit(1);
});
