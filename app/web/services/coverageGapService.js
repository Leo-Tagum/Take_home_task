// @ts-check
import { and, eq, lt } from "drizzle-orm";
import { db } from "../db/client.js";
import { rules } from "../db/schema.js";
import { USE_CASE_REGISTRY, SPEC_TIER_REGISTRY } from "../constants/useCases.js";

const STALE_AFTER_DAYS = 90;

/**
 * The app's logic-based feature (Part 2 requirement): flags use cases with
 * no matching active rule ("hard gap" — a customer picks this persona and
 * gets nothing back regardless of budget tier), personas that are covered
 * at some budget tiers but not others ("partial gap" — see
 * APP_DECISIONS.md, "Persona + budget tier matching": the storefront quiz
 * now matches on persona *and* tier, so an incomplete tier spread is a real,
 * narrower version of the same gap), and active rules nobody has revisited
 * in a while ("stale" — may no longer reflect current hardware/software).
 * All derived queries against `rules`, no separate table needed.
 * @param {string} shopId
 */
export async function getCoverageGaps(shopId) {
  const activeRules = await db
    .select()
    .from(rules)
    .where(and(eq(rules.shopId, shopId), eq(rules.isActive, true)));

  // Persona-level coverage (unchanged meaning from before tier matching
  // existed) — still the right measure of "can this customer get *any*
  // recommendation at all," independent of budget.
  const coveredSlugs = new Set(activeRules.map((r) => r.useCaseSlug));
  const hardGaps = USE_CASE_REGISTRY.filter((uc) => !coveredSlugs.has(uc.slug));

  // Full persona x tier grid — the actual match space the quiz now searches.
  const coveredCombos = new Set(activeRules.map((r) => `${r.useCaseSlug}::${r.specTier}`));
  const partialGaps = USE_CASE_REGISTRY.filter((uc) => coveredSlugs.has(uc.slug))
    .map((uc) => ({
      ...uc,
      missingTiers: SPEC_TIER_REGISTRY.filter((tier) => !coveredCombos.has(`${uc.slug}::${tier.slug}`)),
    }))
    .filter((uc) => uc.missingTiers.length > 0);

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
    hardGaps, // use cases with zero active rules at any tier
    partialGaps, // use cases covered at some tiers but not all, with the missing tiers listed
    staleRules, // active rules untouched for 90+ days
    totalRegistrySize: USE_CASE_REGISTRY.length,
    coveredCount: coveredSlugs.size,
    totalTierCombos: USE_CASE_REGISTRY.length * SPEC_TIER_REGISTRY.length,
    coveredTierCombos: coveredCombos.size,
  };
}
