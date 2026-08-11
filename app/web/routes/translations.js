// @ts-check
import { Router } from "express";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { specTranslations } from "../db/schema.js";
import { asyncHandler, ShopifyApiError } from "../lib/errors.js";
import { validateBody } from "../lib/validate.js";
import { logActivity } from "../lib/activity.js";
import { shopifyGraphql } from "../lib/shopify-graphql.js";

const router = Router();

const translationSchema = z.object({
  specField: z.string().trim().min(1, "Spec field is required").max(100),
  technicalValue: z.string().trim().max(500).default(""),
  plainEnglish: z.string().trim().min(1, "Plain-English translation is required").max(1000),
});
// `spec_translation_unique` (schema.js) is unique on (shop, product, spec
// field) — reject duplicate spec fields here with a friendly message
// instead of letting two "RAM" rows hit that constraint as a raw 500.
const translationsReplaceSchema = z.array(translationSchema).refine(
  (rows) => {
    const seen = new Set();
    for (const row of rows) {
      const key = row.specField.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
    }
    return true;
  },
  { message: "Each spec field can only be used once per product." }
);

const METAFIELDS_SET_MUTATION = `
  mutation SetSpecTranslations($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields { id }
      userErrors { field message }
    }
  }
`;

// Product gid (e.g. "gid://shopify/Product/123") contains slashes, so the
// frontend must call this with encodeURIComponent(gid) in the URL.
router.get(
  "/products/:gid/translations",
  asyncHandler(async (req, res) => {
    const rows = await db
      .select()
      .from(specTranslations)
      .where(and(eq(specTranslations.shopId, res.locals.shopId), eq(specTranslations.productGid, req.params.gid)));
    res.json(rows);
  })
);

router.put(
  "/products/:gid/translations",
  validateBody(translationsReplaceSchema),
  asyncHandler(async (req, res) => {
    const shopId = res.locals.shopId;
    const productGid = req.params.gid;
    const session = res.locals.shopify.session;

    const before = await db
      .select()
      .from(specTranslations)
      .where(and(eq(specTranslations.shopId, shopId), eq(specTranslations.productGid, productGid)));

    await db.transaction(async (tx) => {
      await tx
        .delete(specTranslations)
        .where(and(eq(specTranslations.shopId, shopId), eq(specTranslations.productGid, productGid)));
      if (req.body.length > 0) {
        await tx.insert(specTranslations).values(
          req.body.map((row) => ({ shopId, productGid, ...row }))
        );
      }
    });

    // Sync to the metafield the theme's "What this means for you" section
    // reads (theme/sections/spec-translation.liquid): [{ spec, value, plain }].
    // Wrapped in try/catch so a downstream Shopify failure still reaches
    // logActivity below — the local write above already committed, and the
    // activity log must record that even when the sync half fails.
    let syncError = null;
    try {
      const metafieldValue = JSON.stringify(
        req.body.map((row) => ({ spec: row.specField, value: row.technicalValue, plain: row.plainEnglish }))
      );
      const data = await shopifyGraphql(session, METAFIELDS_SET_MUTATION, {
        metafields: [
          {
            ownerId: productGid,
            namespace: "clearspec",
            key: "spec_translations",
            type: "json",
            value: metafieldValue,
          },
        ],
      });
      if (data?.metafieldsSet?.userErrors?.length > 0) {
        console.error("metafieldsSet userErrors:", data.metafieldsSet.userErrors);
        syncError = "Saved locally, but syncing to the storefront failed. Please try again.";
      } else if (req.body.length > 0) {
        await db
          .update(specTranslations)
          .set({ syncedAt: new Date() })
          .where(and(eq(specTranslations.shopId, shopId), eq(specTranslations.productGid, productGid)));
      }
    } catch (err) {
      console.error("metafieldsSet request failed:", err);
      syncError = "Saved locally, but syncing to the storefront failed. Please try again.";
    }

    const rows = await db
      .select()
      .from(specTranslations)
      .where(and(eq(specTranslations.shopId, shopId), eq(specTranslations.productGid, productGid)));

    await logActivity(shopId, res.locals.shopify.session.shop, "synced", "product", productGid, {
      fields: req.body.map((row) => row.specField),
      before,
      after: rows,
      syncFailed: Boolean(syncError),
    });

    if (syncError) {
      throw new ShopifyApiError(syncError);
    }
    res.json(rows);
  })
);

export default router;
