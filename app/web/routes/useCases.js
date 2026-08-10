// @ts-check
import express from "express";
import { USE_CASE_REGISTRY } from "../constants/useCases.js";

/** Read-only: the canonical 6-persona registry, so the admin UI's rule-form
 * dropdown stays in sync with the same list the quiz and gap-alert logic use. */
export function useCasesRouter() {
  const router = express.Router();

  router.get("/", (_req, res) => {
    res.status(200).json(USE_CASE_REGISTRY);
  });

  return router;
}
