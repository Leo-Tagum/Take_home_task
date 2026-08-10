// @ts-check
import { and, eq, lt } from "drizzle-orm";
import { db } from "../db/client.js";
import { rules } from "../db/schema.js";
import { USE_CASE_REGISTRY } from "../constants/useCases.js";

const STALE_AFTER_DAYS = 90;

/**
 * The app's logic-based feature (Part 2 requirement): flags use cases with
 * no matching active rule ("hard gap" — a customer picks this persona and
 * gets nothing back), and active rules nobody has revisited in a while
 * ("stale" — may no longer reflect current hardware/software). Both are
 * derived queries against `rules`, no separate table needed.
 * @param {string} shopId
 */
export async function getCoverageGaps(shopId) {
  const activeRules = await db
    .select()
    .from(rules)
    .where(and(eq(rules.shopId, shopId), eq(rules.isActive, true)));

  const coveredSlugs = new Set(activeRules.map((r) => r.useCaseSlug));

  const hardGaps = USE_CASE_REGISTRY.filter((uc) => !coveredSlugs.has(uc.slug));

  const staleCutoff = new Date(Date.now() - STALE_AFTER_DAYS * 24 * 60 * 60 * 1000);
  const staleRules = await db
    .select()
    .from(rules)
    .where(
      and(
        eq(rules.shopId, shopId),
        eq(rules.isActive, true),
        lt(rules.updatedAt, staleCutoff)
      )
    );

  return {
    hardGaps, // use cases with zero active rules
    staleRules, // active rules untouched for 90+ days
    totalRegistrySize: USE_CASE_REGISTRY.length,
    coveredCount: coveredSlugs.size,
  };
}
