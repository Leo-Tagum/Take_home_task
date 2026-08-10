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

/** @param {import("express").Response} res */
function shopIdFromSession(res) {
  return res.locals.shopify.session.id;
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
      res.status(201).json(created);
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
      res.status(200).json(updated);
    } catch (err) {
      if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
      throw err;
    }
  });

  router.delete("/:id", async (req, res) => {
    const shopId = shopIdFromSession(res);
    const deleted = await deleteRule(shopId, Number(req.params.id), shopId);
    if (!deleted) return res.status(404).json({ error: "Rule not found" });
    res.status(204).send();
  });

  return router;
}
