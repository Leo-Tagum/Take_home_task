// @ts-check
import express from "express";
import { listActivityLog } from "../services/rulesService.js";

export function activityLogRouter() {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const shopId = res.locals.shopify.session.id;
    const { ruleId, action, limit, offset } = req.query;

    const rows = await listActivityLog(shopId, {
      ruleId: ruleId ? Number(ruleId) : undefined,
      action: action || undefined,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });

    res.status(200).json(rows);
  });

  return router;
}
