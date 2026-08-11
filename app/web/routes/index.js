// @ts-check
import { Router } from "express";
import { asyncHandler } from "../lib/errors.js";
import { getShopId } from "../lib/shops.js";
import dashboardRouter from "./dashboard.js";
import personasRouter from "./personas.js";
import translationsRouter from "./translations.js";
import activityRouter from "./activity.js";

const router = Router();

// Every route below needs `res.locals.shopId` — resolve it once per request
// rather than in each handler. Mounted in index.js after
// `shopify.validateAuthenticatedSession()`, so `res.locals.shopify.session`
// is already guaranteed to exist here.
router.use(
  asyncHandler(async (req, res, next) => {
    const session = res.locals.shopify.session;
    res.locals.shopId = await getShopId(session.shop, session.accessToken ?? "");
    next();
  })
);

router.use(dashboardRouter);
router.use(personasRouter);
router.use(translationsRouter);
router.use(activityRouter);

// Unmatched /api/* paths get a JSON 404 instead of falling through to the
// SPA/static-file handlers registered after this router in index.js.
router.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
});

export default router;
