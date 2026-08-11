// @ts-check
import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/errors.js";
import { listActivity } from "../lib/activity.js";

const router = Router();

const limitSchema = z.coerce.number().int().positive().max(200).default(50);
const offsetSchema = z.coerce.number().int().nonnegative().default(0);

/** Only non-empty strings become a filter — `?action=` from a cleared Select shouldn't filter at all. */
function optionalString(value) {
  return typeof value === "string" && value ? value : undefined;
}

router.get(
  "/activity",
  asyncHandler(async (req, res) => {
    const limit = limitSchema.parse(req.query.limit ?? 50);
    const offset = offsetSchema.parse(req.query.offset ?? 0);
    const action = optionalString(req.query.action);
    const entityType = optionalString(req.query.entityType);

    const { rows, total } = await listActivity(res.locals.shopId, { action, entityType, limit, offset });
    res.json({ rows, total, limit, offset });
  })
);

export default router;
