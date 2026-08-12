// @ts-check
import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { shops } from "../db/schema.js";
import { listRules } from "./rulesService.js";
import shopify from "../shopify.js";

/**
 * Syncs a shop's active rules into a shop-level metafield the theme reads
 * at render time — see APP_DECISIONS.md ("metafields over app proxy"):
 * no live network call per quiz submission, the theme just parses this
 * JSON blob once on page load.
 *
 * Fires synchronously right after a rules mutation commits (called from
 * routes/rules.js, not from rulesService itself — a network call to
 * Shopify's API shouldn't be coupled inside the same transaction as the
 * DB write and audit log). Runs on create/update/delete alike, since a
 * delete changes the theme-visible rule set too.
 *
 * Collection-naming convention for device-type routing (see
 * docs/specs/storefront-quiz-and-recommendation.md, decision #4): the
 * theme constructs two "Shop now" links per result — `${specTier}-laptop`
 * and `${specTier}-desktop` — from this payload's specTier field, so no
 * extra field is needed here for the routing-only device-type choice.
 */

const METAFIELD_NAMESPACE = "custom";
const METAFIELD_KEY = "pc_advisor_rules";

/**
 * @param {string} shopId
 */
export async function syncRulesToMetafield(shopId) {
  const [shopRow] = await db.select().from(shops).where(eq(shops.id, shopId));
  if (!shopRow) {
    throw new Error(`syncRulesToMetafield: no shop record found for session ${shopId}`);
  }

  const activeRules = await listRules(shopId);

  const payload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    rules: activeRules.map((rule) => ({
      useCase: rule.useCaseSlug,
      useCaseLabel: rule.useCaseLabel,
      track: rule.track,
      specTier: rule.specTier,
      productTag: rule.productTag,
      reason: rule.reasonPlain,
      specSummary: rule.specSummary,
      software: rule.softwareRecommendations,
    })),
  };

  const client = new shopify.api.clients.Graphql({
    session: /** @type {any} */ ({ shop: shopRow.shop, accessToken: shopRow.accessToken }),
  });

  const shopIdResponse = await client.request(`#graphql
    query ShopId {
      shop { id }
    }
  `);
  const shopGid = shopIdResponse.data?.shop?.id;
  if (!shopGid) {
    throw new Error("syncRulesToMetafield: could not resolve shop GID");
  }

  const result = await client.request(
    `#graphql
      mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
          metafields { id key namespace }
          userErrors { field message }
        }
      }
    `,
    {
      variables: {
        metafields: [
          {
            ownerId: shopGid,
            namespace: METAFIELD_NAMESPACE,
            key: METAFIELD_KEY,
            type: "json",
            value: JSON.stringify(payload),
          },
        ],
      },
    }
  );

  const userErrors = result.data?.metafieldsSet?.userErrors;
  if (userErrors?.length > 0) {
    throw new Error(`Metafield sync failed: ${userErrors.map((/** @type {{message: string}} */ e) => e.message).join(", ")}`);
  }

  return payload;
}
