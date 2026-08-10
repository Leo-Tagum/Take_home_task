// @ts-check
import express from "express";
import { getDashboardSummary } from "../services/dashboardService.js";

export function dashboardRouter() {
  const router = express.Router();

  router.get("/", async (_req, res) => {
    const shopId = res.locals.shopify.session.id;
    const summary = await getDashboardSummary(shopId);
    res.status(200).json(summary);
  });

  return router;
}
