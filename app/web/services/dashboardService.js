// @ts-check
import { and, eq, gte, count } from "drizzle-orm";
import { db } from "../db/client.js";
import { rules } from "../db/schema.js";
import { getCoverageGaps } from "./coverageGapService.js";
import { listActivityLog } from "./rulesService.js";

const RECENT_ACTIVITY_LIMIT = 10;
const EDITED_RECENTLY_DAYS = 30;

/**
 * Rules-coverage overview for the admin dashboard (Part 2 "Dashboard" requirement).
 * @param {string} shopId
 */
export async function getDashboardSummary(shopId) {
  const [{ activeCount }] = await db
    .select({ activeCount: count() })
    .from(rules)
    .where(and(eq(rules.shopId, shopId), eq(rules.isActive, true)));

  const recentCutoff = new Date(Date.now() - EDITED_RECENTLY_DAYS * 24 * 60 * 60 * 1000);
  const [{ editedRecentlyCount }] = await db
    .select({ editedRecentlyCount: count() })
    .from(rules)
    .where(
      and(
        eq(rules.shopId, shopId),
        eq(rules.isActive, true),
        gte(rules.updatedAt, recentCutoff)
      )
    );

  const {
    hardGaps,
    partialGaps,
    staleRules,
    totalRegistrySize,
    coveredCount,
    totalTierCombos,
    coveredTierCombos,
  } = await getCoverageGaps(shopId);

  const recentActivity = await listActivityLog(shopId, {
    limit: RECENT_ACTIVITY_LIMIT,
  });

  return {
    stats: {
      totalActiveRules: activeCount,
      totalUseCases: totalRegistrySize,
      coveredUseCases: coveredCount,
      gapCount: hardGaps.length,
      partialGapCount: partialGaps.length,
      totalTierCombos,
      coveredTierCombos,
      staleCount: staleRules.length,
      editedRecentlyCount,
    },
    gaps: hardGaps,
    partialGaps,
    staleRules,
    recentActivity,
  };
}
