// @ts-check
import "dotenv/config"; // loads app/web/.env (DATABASE_URL) — must be first, same reason as index.js

import { basename } from "node:path";
import { readFile } from "node:fs/promises";
import { eq, and } from "drizzle-orm";
import { LATEST_API_VERSION } from "@shopify/shopify-api";

import { db } from "../db/index.js";
import { shops, personas, personaProducts } from "../db/schema.js";
import { DrizzleSessionStorage } from "../db/session-storage.js";
import { logActivity } from "../lib/activity.js";
import {
  HERO_PRODUCTS,
  HERO_CATEGORY_LABELS,
  HEALTHY_PERSONA_ASSIGNMENTS,
  WEAK_PERSONA_ASSIGNMENTS,
} from "./hero-products-catalog.js";

/**
 * Task 10.3's seed data pass, in 3 phases (run together or one at a time
 * with flags — see `main()`):
 *
 *   --cleanup   delete the known-broken duplicate products left behind by
 *               an earlier, buggy run of import-computer-parts.js (wrong
 *               prices — GPUs priced $11,000-$34,000 — and half of them
 *               tagged with the old tier-* scheme instead of category:/
 *               budget:/persona:). Hardcoded GID list below, found by
 *               inspecting the live catalog; see the task10 plan notes.
 *   --products  create the 14 hero products from hero-products-catalog.js:
 *               price, tags, image, `clearspec.benefit_line` metafield.
 *   --assign    seed `persona_products` for 5 healthy personas + Gamer's
 *               deliberately weak single assignment (design §3's coverage
 *               example), so the dashboard has real scores and one live
 *               alert on first load — no manual clicking required to set
 *               the "before" state that 10.4's QA pass then fixes live.
 *
 * Same dry-run-by-default safety convention as import-computer-parts.js:
 *   node scripts/seed-demo-data.js --shop <shop>.myshopify.com [--dry-run]
 *   node scripts/seed-demo-data.js --shop <shop>.myshopify.com --commit
 *   node scripts/seed-demo-data.js --shop <shop>.myshopify.com --commit --only cleanup,products
 *
 * Run from app/web/ (`npm run seed:demo -- --shop ...`) so dotenv picks up
 * app/web/.env.
 */

const ACTOR = "seed-demo-data";

// Broken duplicates from the earlier import run (task10.md 10.4 cleanup) —
// wrong prices (this store's currency is USD, so an $8,000-$38,000 CPU/GPU
// is a units bug, not real pricing) and inconsistent/missing tags. Titles
// included only for the dry-run printout; deletion is by id.
const BROKEN_PRODUCT_IDS = [
  "gid://shopify/Product/8210967232574", // ASUS RTX 3050 DUAL OC 6GB Graphics Card — $13,000
  "gid://shopify/Product/8211042172990", // Gigabyte GeForce RTX 5060 Ti EAGLE OC 8GB Graphics Card — $34,000, no tags
  "gid://shopify/Product/8211047776318", // Gigabyte NVIDIA GeForce RTX 3050 Graphic Card — $11,000
  "gid://shopify/Product/8211051774014", // Gigabyte AMD Radeon RX 7600 Gaming OC 8GB GDDR6 Graphics Card — $21,000
  "gid://shopify/Product/8211057901630", // Gigabyte GeForce RTX 5060 Gaming OC 8GB GDDR7 Graphics Card — $21,000
  "gid://shopify/Product/8211089326142", // Intel Core I3 13100f 3.4ghz Cpu — $7,000
  "gid://shopify/Product/8211090014270", // Intel Core i5-13400 2.5ghz Cpu — $14,000
  "gid://shopify/Product/8211098796094", // Intel Core i7-14700 Desktop Processor 20 cores up to 5.4 GHz — $24,000
  "gid://shopify/Product/8211105284158", // Intel Core i9-14900K Desktop Processor — $38,000
  "gid://shopify/Product/8211111706686", // AMD Ryzen 5 5600 6-Core 12-Thread — $8,000
  "gid://shopify/Product/8211120521278", // Samsung 990 Pro 1TB — $16,000
  "gid://shopify/Product/8211124944958", // Kingston A400 SATA — $4,000
  "gid://shopify/Product/8211125698622", // Seagate st3000dm007 Barracuda 3TB — $1,200
];

const RETRIABLE_STATUS = new Set([429, 500, 502, 503, 504]);

async function shopifyGraphql(session, query, variables) {
  const url = `https://${session.shop}/admin/api/${LATEST_API_VERSION}/graphql.json`;
  const request = () =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": session.accessToken },
      body: JSON.stringify({ query, variables }),
    });

  let response = await request();
  if (!response.ok && RETRIABLE_STATUS.has(response.status)) response = await request();
  if (!response.ok) throw new Error(`Shopify Admin API request failed: ${response.status} ${await response.text()}`);

  const json = await response.json();
  if (json.errors) throw new Error(`Shopify GraphQL error: ${JSON.stringify(json.errors)}`);
  return json.data;
}

const PRODUCT_DELETE_MUTATION = `
  mutation DeleteProduct($input: ProductDeleteInput!) {
    productDelete(input: $input) {
      deletedProductId
      userErrors { field message }
    }
  }
`;

const PRODUCT_SEARCH_QUERY = `
  query FindProductByTitle($query: String!) {
    products(first: 5, query: $query) { nodes { id title } }
  }
`;

const CREATE_PRODUCT_MUTATION = `
  mutation CreateHeroProduct($input: ProductInput!) {
    productCreate(input: $input) {
      product { id variants(first: 1) { nodes { id } } }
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
      stagedTargets { url resourceUrl parameters { name value } }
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

const METAFIELDS_SET_MUTATION = `
  mutation SetBenefitLine($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields { id }
      userErrors { field message }
    }
  }
`;

function parseArgs(argv) {
  const args = { shop: null, dryRun: true, only: ["cleanup", "products", "assign"] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--shop") args.shop = argv[++i];
    else if (arg === "--commit") args.dryRun = false;
    else if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--only") args.only = argv[++i].split(",");
    else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(1);
    }
  }
  if (!args.shop) {
    console.error("Usage: node scripts/seed-demo-data.js --shop <shop>.myshopify.com [--commit] [--only cleanup,products,assign]");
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
  return [`category:${entry.category}`, `budget:${entry.budgetTag}`, ...entry.personaTags.map((slug) => `persona:${slug}`)];
}

async function findExistingProduct(session, title) {
  const data = await shopifyGraphql(session, PRODUCT_SEARCH_QUERY, { query: `title:'${escapeForQuery(title)}'` });
  return data?.products?.nodes?.find((node) => node.title.trim().toLowerCase() === title.trim().toLowerCase());
}

async function uploadImage(session, filePath) {
  const filename = basename(filePath);
  const mimeType = mimeTypeFor(filePath);
  const bytes = await readFile(filePath);

  const staged = await shopifyGraphql(session, STAGED_UPLOADS_CREATE_MUTATION, {
    input: [{ filename, mimeType, httpMethod: "POST", resource: "IMAGE", fileSize: String(bytes.length) }],
  });
  const stagedErrors = staged?.stagedUploadsCreate?.userErrors ?? [];
  if (stagedErrors.length > 0) throw new Error(`stagedUploadsCreate failed for ${filename}: ${JSON.stringify(stagedErrors)}`);

  const target = staged.stagedUploadsCreate.stagedTargets[0];
  const form = new FormData();
  for (const { name, value } of target.parameters) form.append(name, value);
  form.append("file", new Blob([bytes], { type: mimeType }), filename);

  const uploadResponse = await fetch(target.url, { method: "POST", body: form });
  if (!uploadResponse.ok) throw new Error(`Image upload failed for ${filename}: ${uploadResponse.status} ${await uploadResponse.text()}`);

  return target.resourceUrl;
}

async function createHeroProduct(session, entry) {
  const createData = await shopifyGraphql(session, CREATE_PRODUCT_MUTATION, {
    input: { title: entry.title, vendor: entry.vendor, productType: HERO_CATEGORY_LABELS[entry.category], tags: tagsFor(entry) },
  });
  const createErrors = createData?.productCreate?.userErrors ?? [];
  if (createErrors.length > 0) throw new Error(`productCreate failed for ${entry.title}: ${JSON.stringify(createErrors)}`);

  const product = createData.productCreate.product;
  const variantId = product.variants.nodes[0]?.id;
  if (variantId) {
    const priceData = await shopifyGraphql(session, SET_VARIANT_PRICE_MUTATION, {
      productId: product.id,
      variants: [{ id: variantId, price: entry.price.toFixed(2) }],
    });
    const priceErrors = priceData?.productVariantsBulkUpdate?.userErrors ?? [];
    if (priceErrors.length > 0) throw new Error(`productVariantsBulkUpdate failed for ${entry.title}: ${JSON.stringify(priceErrors)}`);
  }

  try {
    const resourceUrl = await uploadImage(session, entry.imagePath);
    const mediaData = await shopifyGraphql(session, CREATE_MEDIA_MUTATION, {
      productId: product.id,
      media: [{ originalSource: resourceUrl, mediaContentType: "IMAGE", alt: entry.title }],
    });
    const mediaErrors = mediaData?.productCreateMedia?.mediaUserErrors ?? [];
    if (mediaErrors.length > 0) console.warn(`  ⚠ productCreateMedia warning for ${entry.title}: ${JSON.stringify(mediaErrors)}`);
  } catch (error) {
    console.warn(`  ⚠ image upload failed for ${entry.title} (${basename(entry.imagePath)}): ${error.message}`);
  }

  const benefitData = await shopifyGraphql(session, METAFIELDS_SET_MUTATION, {
    metafields: [
      { ownerId: product.id, namespace: "clearspec", key: "benefit_line", type: "single_line_text_field", value: entry.benefitLine },
    ],
  });
  const benefitErrors = benefitData?.metafieldsSet?.userErrors ?? [];
  if (benefitErrors.length > 0) console.warn(`  ⚠ benefit_line metafield warning for ${entry.title}: ${JSON.stringify(benefitErrors)}`);

  return product.id;
}

async function runCleanup(session, shopRow, dryRun) {
  console.log(`\n== Cleanup: ${BROKEN_PRODUCT_IDS.length} broken duplicate product(s) ==`);
  for (const id of BROKEN_PRODUCT_IDS) {
    if (dryRun) {
      console.log(`  would delete: ${id}`);
      continue;
    }
    try {
      const data = await shopifyGraphql(session, PRODUCT_DELETE_MUTATION, { input: { id } });
      const errors = data?.productDelete?.userErrors ?? [];
      if (errors.length > 0) {
        console.error(`  FAILED to delete ${id}: ${JSON.stringify(errors)}`);
        continue;
      }
      await logActivity(shopRow.id, ACTOR, "deleted", "product", id, { reason: "broken duplicate from earlier import run" });
      console.log(`  deleted: ${id}`);
    } catch (error) {
      console.error(`  FAILED to delete ${id}: ${error.message}`);
    }
  }
}

async function runProducts(session, shopRow, dryRun) {
  console.log(`\n== Hero products: ${HERO_PRODUCTS.length} ==`);
  for (const entry of HERO_PRODUCTS) {
    const label = `${entry.title} — $${entry.price.toFixed(2)} (${HERO_CATEGORY_LABELS[entry.category]})`;
    if (dryRun) {
      console.log(`  would create: ${label}`);
      console.log(`    tags: ${tagsFor(entry).join(", ")}`);
      console.log(`    image: ${basename(entry.imagePath)} — ${entry.imageCredit}`);
      continue;
    }
    try {
      const existing = await findExistingProduct(session, entry.title);
      if (existing) {
        console.log(`  skipped (already exists): ${entry.title} — ${existing.id}`);
        continue;
      }
      const productId = await createHeroProduct(session, entry);
      await logActivity(shopRow.id, ACTOR, "seeded", "product", productId, {
        title: entry.title,
        category: entry.category,
        price: entry.price,
        tags: tagsFor(entry),
      });
      console.log(`  created: ${label} — ${productId}`);
    } catch (error) {
      console.error(`  FAILED: ${entry.title} — ${error.message}`);
    }
  }
}

async function runAssign(session, shopRow, dryRun) {
  console.log(`\n== Persona assignments ==`);
  const allAssignments = { ...HEALTHY_PERSONA_ASSIGNMENTS, ...WEAK_PERSONA_ASSIGNMENTS };

  // Dry run has no shopRow (no DB/Shopify connectivity required) — preview
  // straight off the catalog data without needing a persona lookup.
  const personaByName = dryRun
    ? new Map()
    : new Map((await db.select().from(personas).where(eq(personas.shopId, shopRow.id))).map((p) => [p.name, p]));

  for (const [personaName, items] of Object.entries(allAssignments)) {
    if (dryRun) {
      console.log(`  would assign ${items.length} product(s) to ${personaName}: ${items.map((i) => i.title).join(", ")}`);
      continue;
    }
    const persona = personaByName.get(personaName);
    if (!persona) {
      console.warn(`  ⚠ no persona named "${personaName}" for this shop — run POST /api/personas/seed first`);
      continue;
    }

    const resolved = [];
    for (const item of items) {
      const catalogEntry = HERO_PRODUCTS.find((p) => p.title === item.title);
      if (!catalogEntry) {
        console.warn(`  ⚠ "${item.title}" isn't in HERO_PRODUCTS — skipping for ${personaName}`);
        continue;
      }
      const existing = await findExistingProduct(session, item.title);
      if (!existing) {
        console.warn(`  ⚠ "${item.title}" not found in Shopify — run --only products first — skipping for ${personaName}`);
        continue;
      }
      resolved.push({ productGid: existing.id, productTitle: item.title, fitNote: item.fitNote });
    }

    await db.transaction(async (tx) => {
      await tx.delete(personaProducts).where(eq(personaProducts.personaId, persona.id));
      if (resolved.length > 0) {
        await tx.insert(personaProducts).values(resolved.map((item) => ({ personaId: persona.id, ...item })));
      }
    });
    await logActivity(shopRow.id, ACTOR, "seeded", "persona_products", String(persona.id), {
      personaName,
      count: resolved.length,
      products: resolved.map((r) => r.productTitle),
    });
    console.log(`  assigned ${resolved.length} product(s) to ${personaName}`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  console.log(`${args.dryRun ? "[DRY RUN] " : ""}Seeding demo data for ${args.shop} (phases: ${args.only.join(", ")})`);

  let shopRow = null;
  let session = null;
  if (!args.dryRun) {
    [shopRow] = await db.select().from(shops).where(eq(shops.shopDomain, args.shop)).limit(1);
    if (!shopRow) {
      console.error(`No shop row found for "${args.shop}" — install the app on this store first.`);
      process.exit(1);
    }
    session = await new DrizzleSessionStorage(db).loadSession(`offline_${args.shop}`);
    if (!session) {
      console.error(`No offline session found for "${args.shop}" — install/authenticate the app on this store first.`);
      process.exit(1);
    }
  }

  if (args.only.includes("cleanup")) await runCleanup(session, shopRow, args.dryRun);
  if (args.only.includes("products")) await runProducts(session, shopRow, args.dryRun);
  if (args.only.includes("assign")) await runAssign(session, shopRow, args.dryRun);

  console.log(`\n${args.dryRun ? "[DRY RUN] " : ""}Done.`);
  process.exitCode = 0;
}

main()
  .then(() => process.exit(process.exitCode ?? 0))
  .catch((error) => {
    console.error("Seed script crashed:", error);
    process.exit(1);
  });
