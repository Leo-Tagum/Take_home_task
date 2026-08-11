// @ts-check
import { GraphqlQueryError } from "@shopify/shopify-api";
import shopify from "../shopify.js";
import { ShopifyApiError } from "./errors.js";

const RETRIABLE_STATUS = new Set([429, 500, 502, 503, 504]);

function isRetriable(error) {
  if (error instanceof GraphqlQueryError) {
    const status = error.response?.code;
    return typeof status === "number" && RETRIABLE_STATUS.has(status);
  }
  return false;
}

/**
 * Admin GraphQL request, retried once on 5xx/throttle before surfacing a
 * friendly `ShopifyApiError` (design §4: "retry once on 5xx/throttle, then
 * respond 502 with a friendly message").
 *
 * @param {import("@shopify/shopify-api").Session} session
 * @param {string} query
 * @param {Record<string, unknown>} [variables]
 */
export async function shopifyGraphql(session, query, variables) {
  const client = new shopify.api.clients.Graphql({ session });

  try {
    const response = await client.request(query, variables ? { variables } : undefined);
    return response.data;
  } catch (error) {
    if (!isRetriable(error)) {
      console.error("Shopify GraphQL request failed:", error);
      throw new ShopifyApiError();
    }
    try {
      const response = await client.request(query, variables ? { variables } : undefined);
      return response.data;
    } catch (retryError) {
      console.error("Shopify GraphQL request failed after retry:", retryError);
      throw new ShopifyApiError();
    }
  }
}
