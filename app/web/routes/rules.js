// @ts-check
import express from "express";
import {
  listRules,
  getRule,
  createRule,
  updateRule,
  deleteRule,
  ValidationError,
} from "../services/rulesService.js";
import { syncRulesToMetafield } from "../services/metafieldSyncService.js";

/** @param {import("express").Response} res */
function shopIdFromSession(res) {
  return res.locals.shopify.session.id;
}

/**
 * Best-effort metafield sync after a mutation — a sync failure shouldn't
 * mask a successful DB write (the rule genuinely saved; only the
 * storefront's copy might be a beat behind). Logged, not thrown; see
 * APP_DECISIONS.md "no retry queue" tradeoff for what a production
 * version would add here.
 * @param {string} shopId
 */
async function syncMetafieldBestEffort(shopId) {
  try {
    await syncRulesToMetafield(shopId);
    return null;
  } catch (err) {
    console.error("Metafield sync failed (rule change was still saved):", err);
    return "Rule saved, but syncing to the storefront failed — it may show outdated recommendations until the next successful sync.";
  }
}

export function rulesRouter() {
  const router = express.Router();

  router.get("/", async (_req, res) => {
    const shopId = shopIdFromSession(res);
    const includeInactive = _req.query.includeInactive === "true";
    const rows = await listRules(shopId, { includeInactive });
    res.status(200).json(rows);
  });

  router.get("/:id", async (req, res) => {
    const shopId = shopIdFromSession(res);
    const row = await getRule(shopId, Number(req.params.id));
    if (!row) return res.status(404).json({ error: "Rule not found" });
    res.status(200).json(row);
  });

  router.post("/", async (req, res) => {
    const shopId = shopIdFromSession(res);
    try {
      const created = await createRule(shopId, req.body, shopId);
      const syncWarning = await syncMetafieldBestEffort(shopId);
      res.status(201).json({ ...created, syncWarning });
    } catch (err) {
      if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
      throw err;
    }
  });

  router.put("/:id", async (req, res) => {
    const shopId = shopIdFromSession(res);
    try {
      const updated = await updateRule(shopId, Number(req.params.id), req.body, shopId);
      if (!updated) return res.status(404).json({ error: "Rule not found" });
      const syncWarning = await syncMetafieldBestEffort(shopId);
      res.status(200).json({ ...updated, syncWarning });
    } catch (err) {
      if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
      throw err;
    }
  });

  router.delete("/:id", async (req, res) => {
    const shopId = shopIdFromSession(res);
    const deleted = await deleteRule(shopId, Number(req.params.id), shopId);
    if (!deleted) return res.status(404).json({ error: "Rule not found" });
    await syncMetafieldBestEffort(shopId);
    res.status(204).send();
  });

  return router;
}
