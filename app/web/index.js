// @ts-check
import "dotenv/config"; // loads app/web/.env (DATABASE_URL) — must run before ./shopify.js -> ./db/index.js
import { join } from "path";
import { readFileSync } from "fs";
import express from "express";
import serveStatic from "serve-static";

import shopify from "./shopify.js";
import productCreator from "./product-creator.js";
import PrivacyWebhookHandlers from "./privacy.js";
import { upsertShop } from "./lib/shops.js";
import apiRouter from "./routes/index.js";
import { asyncHandler, errorHandler } from "./lib/errors.js";

const PORT = parseInt(
  process.env.BACKEND_PORT || process.env.PORT || "3000",
  10
);

const STATIC_PATH =
  process.env.NODE_ENV === "production"
    ? `${process.cwd()}/frontend/dist`
    : `${process.cwd()}/frontend/`;

const app = express();

// Set up Shopify authentication and webhook handling
app.get(shopify.config.auth.path, shopify.auth.begin());
app.get(
  shopify.config.auth.callbackPath,
  shopify.auth.callback(),
  async (req, res, next) => {
    // Task 7.3: on successful auth, upsert the `shops` row (id/domain/token
    // — the cheap lookup table API routes use instead of joining sessions).
    try {
      const session = res.locals.shopify.session;
      await upsertShop(session.shop, session.accessToken ?? "");
      next();
    } catch (error) {
      next(error);
    }
  },
  shopify.redirectToShopifyOrAppRoot()
);
app.post(
  shopify.config.webhooks.path,
  shopify.processWebhooks({ webhookHandlers: PrivacyWebhookHandlers })
);

// If you are adding routes outside of the /api path, remember to
// also add a proxy rule for them in web/frontend/vite.config.js

app.use("/api/*", shopify.validateAuthenticatedSession());

app.use(express.json());

app.get(
  "/api/products/count",
  asyncHandler(async (_req, res) => {
    const client = new shopify.api.clients.Graphql({
      session: res.locals.shopify.session,
    });

    const countData = await client.request(`
    query shopifyProductCount {
      productsCount {
        count
      }
    }
  `);

    res.status(200).send({ count: countData.data.productsCount.count });
  })
);

app.post("/api/products", async (_req, res) => {
  let status = 200;
  let error = null;

  try {
    await productCreator(res.locals.shopify.session);
  } catch (e) {
    console.log(`Failed to process products/create: ${e.message}`);
    status = 500;
    error = e.message;
  }
  res.status(status).send({ success: status === 200, error });
});

// Task 7.4 — Persona Manager API (personas, translations, activity, dashboard)
app.use("/api", apiRouter);

app.use(shopify.cspHeaders());
app.use(serveStatic(STATIC_PATH, { index: false }));

app.use("/*", shopify.ensureInstalledOnShop(), async (_req, res, _next) => {
  return res
    .status(200)
    .set("Content-Type", "text/html")
    .send(
      readFileSync(join(STATIC_PATH, "index.html"))
        .toString()
        .replace("%VITE_SHOPIFY_API_KEY%", process.env.SHOPIFY_API_KEY || "")
    );
});

// Task 7.5 — central error handler: no unhandled rejections reach the client
// as a raw stack trace; every asyncHandler-wrapped route funnels here.
app.use(errorHandler);

app.listen(PORT);
