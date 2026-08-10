// @ts-check
import express from "express";
import {
  listRules,
  getRule,
  createRule,
  updateRule,
  deleteRule,
} from "../services/rulesService.js";

const REQUIRED_FIELDS = [
  "useCaseSlug",
  "useCaseLabel",
  "track",
  "specTier",
  "reasonPlain",
  "specSummary",
  "productTag",
  "softwareRecommendations",
];

/** @param {Record<string, unknown>} body */
function validateRulePayload(body) {
  const missing = REQUIRED_FIELDS.filter((field) => body[field] === undefined || body[field] === null || body[field] === "");
  if (missing.length > 0) {
    return `Missing required field(s): ${missing.join(", ")}`;
  }
  return null;
}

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
    const validationError = validateRulePayload(req.body);
    if (validationError) return res.status(400).json({ error: validationError });

    const created = await createRule(shopId, req.body, shopId);
    res.status(201).json(created);
  });

  router.put("/:id", async (req, res) => {
    const shopId = shopIdFromSession(res);
    const updated = await updateRule(shopId, Number(req.params.id), req.body, shopId);
    if (!updated) return res.status(404).json({ error: "Rule not found" });
    res.status(200).json(updated);
  });

  router.delete("/:id", async (req, res) => {
    const shopId = shopIdFromSession(res);
    const deleted = await deleteRule(shopId, Number(req.params.id), shopId);
    if (!deleted) return res.status(404).json({ error: "Rule not found" });
    res.status(204).send();
  });

  return router;
}
