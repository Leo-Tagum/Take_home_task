// @ts-check
import { Router } from "express";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import { activityLog, personaProducts, personas } from "../db/schema.js";
import { asyncHandler } from "../lib/errors.js";
import { getProductSnapshots } from "../lib/product-cache.js";
import { coverageScore } from "../logic/coverage.js";

const router = Router();

/**
 * "Is my quiz actually working?" — persona coverage cards + gap alerts +
 * recent activity, in one call (design §3 Dashboard screen).
 */
router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const shopId = res.locals.shopId;
    const session = res.locals.shopify.session;

    const personaRows = await db
      .select()
      .from(personas)
      .where(eq(personas.shopId, shopId))
      .orderBy(personas.id);

    const assignmentsByPersona = new Map();
    if (personaRows.length > 0) {
      const personaIds = personaRows.map((p) => p.id);
      const assignments = await db
        .select()
        .from(personaProducts)
        .where(inArray(personaProducts.personaId, personaIds));
      for (const assignment of assignments) {
        const list = assignmentsByPersona.get(assignment.personaId) ?? [];
        list.push(assignment);
        assignmentsByPersona.set(assignment.personaId, list);
      }
    }

    const allGids = [...assignmentsByPersona.values()].flat().map((a) => a.productGid);
    const snapshots = await getProductSnapshots(shopId, session, allGids);

    const alerts = [];
    const personaCards = personaRows.map((persona) => {
      const assignments = assignmentsByPersona.get(persona.id) ?? [];
      const products = assignments.map(
        (a) => snapshots.get(a.productGid) ?? { price: 0, available: false }
      );

      const { score, breakdown, alerts: personaAlerts } = coverageScore({
        persona: { name: persona.name, budgetMin: persona.budgetMin, budgetMax: persona.budgetMax },
        products,
      });

      for (const message of personaAlerts) {
        alerts.push({ personaId: persona.id, personaName: persona.name, message });
      }

      // Priced products only (a missing Shopify snapshot defaults to price
      // 0, which would otherwise drag the low end of the range to $0) —
      // frontend's "budget-fit line" (task8.md 8.2): "Covers $800–$2,400
      // of a $600–$1,500 target."
      const pricedProducts = products.filter((p) => p.price > 0);
      const priceRange =
        pricedProducts.length > 0
          ? {
              min: Math.min(...pricedProducts.map((p) => p.price)),
              max: Math.max(...pricedProducts.map((p) => p.price)),
            }
          : null;

      return {
        id: persona.id,
        name: persona.name,
        icon: persona.icon,
        description: persona.description,
        budgetMin: persona.budgetMin,
        budgetMax: persona.budgetMax,
        active: persona.active,
        productCount: assignments.length,
        score,
        breakdown,
        priceRange,
      };
    });

    const recentActivity = await db
      .select()
      .from(activityLog)
      .where(eq(activityLog.shopId, shopId))
      .orderBy(desc(activityLog.createdAt))
      .limit(10);

    res.json({ personas: personaCards, alerts, recentActivity });
  })
);

export default router;
