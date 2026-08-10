// @ts-check
import express from "express";
import { listActivityLog } from "../services/rulesService.js";

const VALID_ACTIONS = /** @type {const} */ (["create", "update", "delete"]);

export function activityLogRouter() {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const shopId = res.locals.shopify.session.id;
    const { ruleId, action, limit, offset } = req.query;

    // action comes from a query string — could be anything. Only pass it
    // through if it's actually one of the three valid values, otherwise
    // treat it as absent rather than letting a malformed filter through.
    const validAction = VALID_ACTIONS.find((valid) => valid === action);

    const rows = await listActivityLog(shopId, {
      ruleId: ruleId ? Number(ruleId) : undefined,
      action: validAction,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });

    res.status(200).json(rows);
  });

  return router;
}
