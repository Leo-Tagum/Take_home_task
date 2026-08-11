// @ts-check
import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/errors.js";
import { listActivity } from "../lib/activity.js";

const router = Router();

const queryLimitSchema = z.coerce.number().int().positive().max(200).default(50);

router.get(
  "/activity",
  asyncHandler(async (req, res) => {
    const limit = queryLimitSchema.parse(req.query.limit ?? 50);
    const type = typeof req.query.type === "string" && req.query.type ? req.query.type : undefined;
    const rows = await listActivity(res.locals.shopId, { type, limit });
    res.json(rows);
  })
);

export default router;
