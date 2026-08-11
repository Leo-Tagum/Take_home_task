// @ts-check
import { Router } from "express";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { personas, personaProducts } from "../db/schema.js";
import { asyncHandler } from "../lib/errors.js";
import { validateBody } from "../lib/validate.js";
import { logActivity } from "../lib/activity.js";
import { getProductSnapshots } from "../lib/product-cache.js";

const router = Router();

const personaCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  icon: z.string().trim().min(1).max(32).default("🧑"),
  description: z.string().trim().max(2000).default(""),
  budgetMin: z.number().int().nonnegative().default(0),
  budgetMax: z.number().int().nonnegative().default(0),
  active: z.boolean().default(true),
});

const personaUpdateSchema = personaCreateSchema.partial();

const productAssignmentSchema = z.object({
  productGid: z.string().trim().min(1, "productGid is required"),
  productTitle: z.string().trim().max(500).default(""),
  fitNote: z.string().trim().max(1000).default(""),
});
// `persona_product_unique` (schema.js) is unique on (persona_id, product_gid)
// — reject duplicate productGids here with a friendly message instead of
// letting two assignments of the same product hit that constraint as a raw
// 500 (same pattern as translationsReplaceSchema in routes/translations.js).
const productsReplaceSchema = z.array(productAssignmentSchema).refine(
  (rows) => {
    const seen = new Set();
    for (const row of rows) {
      if (seen.has(row.productGid)) return false;
      seen.add(row.productGid);
    }
    return true;
  },
  { message: "Each product can only be assigned once per persona." }
);

/** 6 Clearspec starter personas (design doc §1) with sensible budget ranges. */
const STARTER_PERSONAS = [
  {
    name: "Teen PC-Building Beginner",
    icon: "🛠️",
    description: "First-time PC builder — needs the most guidance and clear, simple parts.",
    budgetMin: 600,
    budgetMax: 1200,
  },
  {
    name: "Architecture Student",
    icon: "📐",
    description: "Runs Revit and SketchUp — needs a capable GPU and enough RAM for big files.",
    budgetMin: 1200,
    budgetMax: 2500,
  },
  {
    name: "Video Editor",
    icon: "🎬",
    description: "Renders and exports video — needs raw power, fast storage, and a color-accurate screen.",
    budgetMin: 1800,
    budgetMax: 3500,
  },
  {
    name: "Everyday Student",
    icon: "📚",
    description: "Word, Excel, browsing, and lectures — budget-friendly and reliable.",
    budgetMin: 500,
    budgetMax: 1000,
  },
  {
    name: "Teacher",
    icon: "🍎",
    description: "Presentations and video calls — values simplicity and reliability over raw power.",
    budgetMin: 600,
    budgetMax: 1300,
  },
  {
    name: "Gamer",
    icon: "🎮",
    description: "Wants the best performance per dollar and a high refresh-rate monitor.",
    budgetMin: 900,
    budgetMax: 2200,
  },
];

router.get(
  "/personas",
  asyncHandler(async (req, res) => {
    const shopId = res.locals.shopId;
    const rows = await db
      .select({
        id: personas.id,
        name: personas.name,
        icon: personas.icon,
        description: personas.description,
        budgetMin: personas.budgetMin,
        budgetMax: personas.budgetMax,
        active: personas.active,
        createdAt: personas.createdAt,
        updatedAt: personas.updatedAt,
        productCount: sql`count(${personaProducts.id})`.mapWith(Number),
      })
      .from(personas)
      .leftJoin(personaProducts, eq(personaProducts.personaId, personas.id))
      .where(eq(personas.shopId, shopId))
      .groupBy(personas.id)
      .orderBy(personas.id);

    res.json(rows);
  })
);

router.get(
  "/personas/:id",
  asyncHandler(async (req, res) => {
    const persona = await findPersonaOrNotFound(res, res.locals.shopId, req.params.id);
    if (!persona) return;

    const assignments = await db
      .select()
      .from(personaProducts)
      .where(eq(personaProducts.personaId, persona.id));

    // Price/thumbnail are never stored locally (same call dashboard.js makes
    // for coverage math) — the editor's product list always shows live
    // Shopify data instead of a snapshot that can drift out of date.
    const snapshots = await getProductSnapshots(
      res.locals.shopId,
      res.locals.shopify.session,
      assignments.map((a) => a.productGid)
    );
    const products = assignments.map((a) => {
      const snapshot = snapshots.get(a.productGid);
      return {
        ...a,
        price: snapshot?.price ?? null,
        thumbnail: snapshot?.thumbnail ?? null,
        available: snapshot?.available ?? null,
      };
    });

    res.json({ ...persona, products });
  })
);

router.post(
  "/personas",
  validateBody(personaCreateSchema),
  asyncHandler(async (req, res) => {
    if (!validateBudgetRange(req.body.budgetMin, req.body.budgetMax, res)) return;

    const shopId = res.locals.shopId;
    const [{ insertId }] = await db.insert(personas).values({ shopId, ...req.body });
    const [created] = await db.select().from(personas).where(eq(personas.id, insertId));

    await logActivity(shopId, actorFor(res), "created", "persona", String(insertId), req.body);
    res.status(201).json(created);
  })
);

router.post(
  "/personas/seed",
  asyncHandler(async (req, res) => {
    const shopId = res.locals.shopId;
    const [{ count }] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(personas)
      .where(eq(personas.shopId, shopId));

    if (count > 0) {
      return res.json({ seeded: false, reason: "Personas already exist for this shop." });
    }

    await db.insert(personas).values(STARTER_PERSONAS.map((p) => ({ shopId, ...p })));
    await logActivity(shopId, actorFor(res), "seeded", "persona", null, {
      count: STARTER_PERSONAS.length,
      names: STARTER_PERSONAS.map((p) => p.name),
    });

    res.status(201).json({ seeded: true, count: STARTER_PERSONAS.length });
  })
);

router.patch(
  "/personas/:id",
  validateBody(personaUpdateSchema),
  asyncHandler(async (req, res) => {
    const before = await findPersonaOrNotFound(res, res.locals.shopId, req.params.id);
    if (!before) return;

    // PATCH bodies are partial (personaUpdateSchema.partial()), so budget
    // bounds are checked against the *effective* range — before's value for
    // whichever side wasn't sent in this request — not just the two fields
    // that happen to be present.
    const effectiveMin = req.body.budgetMin ?? before.budgetMin;
    const effectiveMax = req.body.budgetMax ?? before.budgetMax;
    if (!validateBudgetRange(effectiveMin, effectiveMax, res)) return;

    if (Object.keys(req.body).length > 0) {
      await db
        .update(personas)
        .set(req.body)
        .where(and(eq(personas.id, before.id), eq(personas.shopId, res.locals.shopId)));
    }
    const [after] = await db.select().from(personas).where(eq(personas.id, before.id));

    await logActivity(res.locals.shopId, actorFor(res), "updated", "persona", String(before.id), {
      before,
      after,
    });
    res.json(after);
  })
);

router.delete(
  "/personas/:id",
  asyncHandler(async (req, res) => {
    const persona = await findPersonaOrNotFound(res, res.locals.shopId, req.params.id);
    if (!persona) return;

    await db
      .delete(personas)
      .where(and(eq(personas.id, persona.id), eq(personas.shopId, res.locals.shopId)));

    await logActivity(res.locals.shopId, actorFor(res), "deleted", "persona", String(persona.id), {
      name: persona.name,
    });
    res.status(204).end();
  })
);

router.put(
  "/personas/:id/products",
  validateBody(productsReplaceSchema),
  asyncHandler(async (req, res) => {
    const persona = await findPersonaOrNotFound(res, res.locals.shopId, req.params.id);
    if (!persona) return;

    const before = await db
      .select()
      .from(personaProducts)
      .where(eq(personaProducts.personaId, persona.id));

    await db.transaction(async (tx) => {
      await tx.delete(personaProducts).where(eq(personaProducts.personaId, persona.id));
      if (req.body.length > 0) {
        await tx.insert(personaProducts).values(
          req.body.map((item) => ({ personaId: persona.id, ...item }))
        );
      }
    });

    const products = await db
      .select()
      .from(personaProducts)
      .where(eq(personaProducts.personaId, persona.id));

    await logActivity(res.locals.shopId, actorFor(res), "updated", "persona_products", String(persona.id), {
      count: products.length,
      before,
      after: products,
    });
    res.json(products);
  })
);

/** Shop domain — offline sessions have no user name (task7.md 7.4). */
function actorFor(res) {
  return res.locals.shopify.session.shop;
}

/**
 * Cross-field check Zod's per-field schema can't express on its own (and
 * that `personaUpdateSchema.partial()` rules out doing via `.refine()` —
 * see the PATCH handler). Writes the 422 directly, in the same shape
 * `lib/errors.js`'s Zod branch produces, so the frontend's one `ApiError`
 * code path (utils/api.js) handles both identically.
 * @returns {boolean} whether the range is valid
 */
function validateBudgetRange(budgetMin, budgetMax, res) {
  if (budgetMin > budgetMax) {
    res.status(422).json({
      error: "Some fields need a second look.",
      fields: { budgetMax: ["Budget max must be greater than or equal to budget min."] },
    });
    return false;
  }
  return true;
}

/** @returns {Promise<typeof personas.$inferSelect | null>} */
async function findPersonaOrNotFound(res, shopId, id) {
  const personaId = Number(id);
  if (!Number.isInteger(personaId)) {
    res.status(404).json({ error: "Persona not found." });
    return null;
  }
  const [persona] = await db
    .select()
    .from(personas)
    .where(and(eq(personas.id, personaId), eq(personas.shopId, shopId)));

  if (!persona) {
    res.status(404).json({ error: "Persona not found." });
    return null;
  }
  return persona;
}

export default router;
